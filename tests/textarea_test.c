/* Text area programmatic edits share the undo stack with typing.
 *
 * SPDX-License-Identifier: GPL-2.0-or-later */

#include <stdio.h>
#include <string.h>

#include "BUI_kit.h"

static int g_fail = 0;
#define CHECK(c) \
  do { \
    if (!(c)) { \
      printf("FAIL %s:%d: %s\n", __FILE__, __LINE__, #c); \
      g_fail = 1; \
    } \
  } while (0)

static BKContext *g_ctx;
static BKNode *g_area;
static BKNode *g_grow;
static int g_normalize;

static void on_emit(void *data, BKNode *node, int kind, void *ref, double a, double b)
{
  (void)data;
  (void)a;
  (void)b;
  if (kind == BK_EV_CHANGE && node == g_area && g_normalize) {
    g_normalize = 0;
    BK_set_str(g_area, "value", "B"); /* same interaction as the typed edit */
    return;
  }
  if (kind == BK_EV_KEY && ref && strstr((const char *)ref, "F5")) {
    BK_set_str(g_area, "value", "programmatic");
    BK_key_taken(g_ctx);
  }
  else if (kind == BK_EV_KEY && ref && strstr((const char *)ref, "F6")) {
    BK_set_str(g_grow, "value", "short");
    BK_key_taken(g_ctx);
  }
  else if (kind == BK_EV_KEYRELEASE && ref && strstr((const char *)ref, "F8")) {
    BK_set_str(g_area, "value", "release");
  }
}

int main(void)
{
  BKNode *root = BK_node_new("column");
  BK_set_num(root, "events", 1);
  g_area = BK_node_new("textarea");
  BK_set_str(g_area, "value", "original");
  BK_node_add(root, g_area, -1);

  g_grow = BK_node_new("textarea");
  BK_set_num(g_grow, "html", 1);
  BK_set_num(g_grow, "grow", 1);
  BK_set_num(g_grow, "rows", 1);
  BK_set_num(g_grow, "measure_w", 1000);
  BK_set_str(g_grow, "value", "one\ntwo\nthree");
  BK_node_add(root, g_grow, -1);

  g_ctx = BK_context_new(root);
  BKHost host = {0};
  host.emit = on_emit;
  BK_context_set_host(g_ctx, &host);
  BK_focus_node(g_ctx, g_area);

  int depth = 0, redo = 0;
  BK_key(g_ctx, "", "F5", 0);
  CHECK(strcmp(BK_get_str(g_area, "value"), "programmatic") == 0);
  CHECK(BK_undo_depth(g_ctx, &redo) == 1 && redo == 0);

  /* Setting the same text again must not add an undo step. */
  BK_key(g_ctx, "", "F5", 0);
  CHECK(strcmp(BK_get_str(g_area, "value"), "programmatic") == 0);
  CHECK(BK_undo_depth(g_ctx, &redo) == 1 && redo == 0);

  CHECK(BK_undo(g_ctx) != 0);
  CHECK(strcmp(BK_get_str(g_area, "value"), "original") == 0);
  CHECK(BK_redo(g_ctx) != 0);
  CHECK(strcmp(BK_get_str(g_area, "value"), "programmatic") == 0);

  /* Typing, then a programmatic replacement: undo leaves the replacement in the redo branch. */
  BK_textarea_set_caret(g_area, (int)strlen(BK_get_str(g_area, "value")));
  BK_key(g_ctx, "a", "a", 0);
  CHECK(strcmp(BK_get_str(g_area, "value"), "programmatica") == 0);
  BK_key(g_ctx, "", "F5", 0);
  CHECK(strcmp(BK_get_str(g_area, "value"), "programmatic") == 0);
  depth = BK_undo_depth(g_ctx, &redo);
  CHECK(depth == 3 && redo == 0);

  CHECK(BK_undo(g_ctx) != 0);
  CHECK(strcmp(BK_get_str(g_area, "value"), "programmatica") == 0);
  depth = BK_undo_depth(g_ctx, &redo);
  CHECK(depth == 2 && redo == 1);

  /* New typing is a fresh step: it drops the stale redo branch and cannot merge into earlier typing. */
  BK_textarea_set_caret(g_area, (int)strlen(BK_get_str(g_area, "value")));
  BK_key(g_ctx, "x", "x", 0);
  CHECK(strcmp(BK_get_str(g_area, "value"), "programmaticax") == 0);
  depth = BK_undo_depth(g_ctx, &redo);
  CHECK(depth == 3 && redo == 0);
  CHECK(BK_redo(g_ctx) == 0);
  CHECK(strcmp(BK_get_str(g_area, "value"), "programmaticax") == 0);

  CHECK(BK_undo(g_ctx) != 0);
  CHECK(strcmp(BK_get_str(g_area, "value"), "programmatica") == 0);
  CHECK(BK_redo(g_ctx) != 0);
  CHECK(strcmp(BK_get_str(g_area, "value"), "programmaticax") == 0);

  /* Undoing a growing HTML field's value must refresh its cached natural height. */
  int nat_full[2], nat_short[2], nat_undo[2];
  BK_node_natural(g_grow, nat_full);
  BK_key(g_ctx, "", "F6", 0);
  CHECK(strcmp(BK_get_str(g_grow, "value"), "short") == 0);
  BK_node_natural(g_grow, nat_short);
  CHECK(nat_short[1] < nat_full[1]);
  CHECK(BK_undo(g_ctx) != 0);
  CHECK(strcmp(BK_get_str(g_grow, "value"), "one\ntwo\nthree") == 0);
  BK_node_natural(g_grow, nat_undo);
  CHECK(nat_undo[1] == nat_full[1]);

  /* A replacement in the same interaction as typing is its own entry, so undo can stop at B. */
  g_normalize = 1;
  BK_textarea_set_caret(g_area, (int)strlen(BK_get_str(g_area, "value")));
  BK_key(g_ctx, "a", "a", 0);
  CHECK(strcmp(BK_get_str(g_area, "value"), "B") == 0);
  BK_textarea_set_caret(g_area, (int)strlen(BK_get_str(g_area, "value")));
  BK_key(g_ctx, "x", "x", 0);
  CHECK(strcmp(BK_get_str(g_area, "value"), "Bx") == 0);
  CHECK(BK_undo(g_ctx) != 0);
  CHECK(strcmp(BK_get_str(g_area, "value"), "B") == 0);
  CHECK(BK_undo(g_ctx) != 0);
  CHECK(strcmp(BK_get_str(g_area, "value"), "programmaticax") == 0);

  /* Key-release callbacks run in an input scope too, so their edits are undoable. */
  BK_key_release(g_ctx, "F8", 0);
  CHECK(strcmp(BK_get_str(g_area, "value"), "release") == 0);
  CHECK(BK_undo(g_ctx) != 0);
  CHECK(strcmp(BK_get_str(g_area, "value"), "programmaticax") == 0);

  BK_context_free(g_ctx);
  BK_node_free(root);
  return g_fail ? 1 : 0;
}