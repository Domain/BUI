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

static void on_emit(void *data, BKNode *node, int kind, void *ref, double a, double b)
{
  (void)data;
  (void)node;
  (void)a;
  (void)b;
  if (kind == BK_EV_KEY && ref && strstr((const char *)ref, "F5")) {
    BK_set_str(g_area, "value", "programmatic");
    BK_key_taken(g_ctx);
  }
}

int main(void)
{
  BKNode *root = BK_node_new("column");
  BK_set_num(root, "events", 1);
  g_area = BK_node_new("textarea");
  BK_set_str(g_area, "value", "original");
  BK_node_add(root, g_area, -1);

  g_ctx = BK_context_new(root);
  BKHost host = {0};
  host.emit = on_emit;
  BK_context_set_host(g_ctx, &host);
  BK_focus_node(g_ctx, g_area);
  BK_key(g_ctx, "", "F5", 0);
  CHECK(strcmp(BK_get_str(g_area, "value"), "programmatic") == 0);

  CHECK(BK_undo(g_ctx) != 0);
  CHECK(strcmp(BK_get_str(g_area, "value"), "original") == 0);
  CHECK(BK_redo(g_ctx) != 0);
  CHECK(strcmp(BK_get_str(g_area, "value"), "programmatic") == 0);

  BK_context_free(g_ctx);
  BK_node_free(root);
  return g_fail ? 1 : 0;
}