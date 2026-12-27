/* Textarea range edits, their undo and the incrementally updated line index.
 *
 * SPDX-License-Identifier: GPL-2.0-or-later */

#include <stdio.h>
#include <stdlib.h>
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

static BKNode *g_u;
static int g_release;

static void host_emit(void *data, BKNode *node, int kind, void *ref, double a, double b)
{
  (void)data;
  (void)node;
  (void)ref;
  (void)a;
  (void)b;
  if (kind == BK_EV_KEYRELEASE && g_release) {
    g_release = 0;
    BK_set_str(g_u, "value", "release"); /* unforced edit inside the release review scope */
  }
}

static int ref_line(const char *s, int len, int off)
{
  int line = 0;
  for (int i = 0; i < off && i < len; i++) {
    if (s[i] == '\n') {
      line++;
    }
  }
  return line;
}

int main(void)
{
  BKNode *root = BK_node_new("column");
  BKNode *u = BK_node_new("textarea");
  BKNode *v = BK_node_new("textarea");
  BKNode *g = BK_node_new("textarea");
  BKNode *w = BK_node_new("textarea");
  BK_set_num(w, "events", 1);
  BK_set_num(g, "html", 1);
  BK_set_num(g, "grow", 1);
  BK_set_num(g, "rows", 1);
  BK_set_num(g, "measure_w", 1000);
  BK_set_str(g, "value", "one");
  BK_node_add(root, u, -1);
  BK_node_add(root, v, -1);
  BK_node_add(root, g, -1);
  BK_node_add(root, w, -1);
  BKContext *ctx = BK_context_new(root);
  BKHost host = {0};
  host.emit = host_emit;
  BK_context_set_host(ctx, &host);

  /* --- host range replacement, text accessors and caret line --------------------------- */
  BK_set_str(u, "value", "abc\ndef");
  CHECK(BK_textarea_length(u) == 7);
  CHECK(strcmp(BK_textarea_text(u), "abc\ndef") == 0);
  CHECK(strcmp(BK_get_str(u, "value"), "abc\ndef") == 0);
  BK_textarea_set_caret(u, 5);
  CHECK(BK_textarea_caret_line(u) == 1);
  BK_textarea_set_caret(u, 3);
  CHECK(BK_textarea_caret_line(u) == 0);
  int redo = 0;
  CHECK(BK_undo_depth(ctx, &redo) == 0);

  CHECK(BK_textarea_replace(u, 4, 5, "XY", 2) == 1);
  CHECK(strcmp(BK_textarea_text(u), "abc\nXYef") == 0);
  CHECK(BK_textarea_length(u) == 8);
  CHECK(BK_undo_depth(ctx, &redo) == 1); /* host-driven: its own undo step */
  CHECK(BK_undo(ctx) == 1 && strcmp(BK_textarea_text(u), "abc\ndef") == 0);
  CHECK(BK_redo(ctx) == 1 && strcmp(BK_textarea_text(u), "abc\nXYef") == 0);

  /* two host replacements are two undo steps */
  CHECK(BK_textarea_replace(u, 0, 0, "1", 1) == 1);
  CHECK(BK_textarea_replace(u, 0, 0, "2", 1) == 1);
  CHECK(strcmp(BK_textarea_text(u), "21abc\nXYef") == 0);
  CHECK(BK_undo(ctx) == 1 && strcmp(BK_textarea_text(u), "1abc\nXYef") == 0);
  /* no-op edits report no change and add no step */
  CHECK(BK_textarea_replace(u, 0, 1, "1", 1) == 0);
  CHECK(BK_textarea_replace(u, 2, 2, "", 0) == 0);
  CHECK(BK_undo_depth(ctx, &redo) == 2);

  /* embedded NUL is refused and leaves the text alone */
  CHECK(BK_textarea_replace(u, 0, 0, "A\0B", 3) == 0);
  CHECK(strcmp(BK_textarea_text(u), "1abc\nXYef") == 0);
  /* a replacement borrowing the textarea buffer is snapshotted first */
  BK_set_str(u, "value", "abcdef");
  CHECK(BK_textarea_replace(u, 0, 1, BK_textarea_text(u) + 2, 2) == 1);
  CHECK(strcmp(BK_textarea_text(u), "cdbcdef") == 0);
  /* clamps out-of-range offsets */
  CHECK(BK_textarea_replace(u, -5, 100, "Z", 1) == 1);
  CHECK(strcmp(BK_textarea_text(u), "Z") == 0);
  CHECK(BK_textarea_length(u) == 1);

  /* whole-value writes edit only the differing middle and keep the line index right */
  BK_set_str(u, "value", "prefix\nmiddle\nsuffix");
  BK_textarea_set_caret(u, 8);
  CHECK(BK_textarea_caret_line(u) == 1);
  BK_set_str(u, "value", "prefix\nNEW\nmiddle\nsuffix");
  CHECK(strcmp(BK_textarea_text(u), "prefix\nNEW\nmiddle\nsuffix") == 0);
  CHECK(BK_textarea_length(u) == 24);
  BK_textarea_set_caret(u, 12);
  CHECK(BK_textarea_caret_line(u) == 2);

  /* --- typed edits update the line index and coalesce into one undo step --------------- */
  BK_set_str(v, "value", "one\ntwo");
  BK_focus_node(ctx, v);
  BK_textarea_set_caret(v, 7);
  BK_key(ctx, "", "Return", 0);
  CHECK(strcmp(BK_textarea_text(v), "one\ntwo\n") == 0);
  CHECK(BK_textarea_caret(v) == 8 && BK_textarea_caret_line(v) == 2);
  CHECK(BK_undo(ctx) == 1 && strcmp(BK_textarea_text(v), "one\ntwo") == 0);
  BK_textarea_set_caret(v, 4);
  BK_key(ctx, "", "BackSpace", 0);
  CHECK(strcmp(BK_textarea_text(v), "onetwo") == 0);
  CHECK(BK_textarea_caret_line(v) == 0);
  BK_key(ctx, "X", "X", 0);
  CHECK(strcmp(BK_textarea_text(v), "oneXtwo") == 0);
  CHECK(BK_textarea_caret(v) == 4 && BK_textarea_caret_line(v) == 0);

  /* non-recorded programmatic edits still keep the line index right */
  BK_textarea_insert(v, 0, "a\nb\n");
  CHECK(strcmp(BK_textarea_text(v), "a\nb\noneXtwo") == 0);
  CHECK(BK_textarea_caret(v) == 8 && BK_textarea_caret_line(v) == 2);
  BK_textarea_delete(v, 0, 4);
  CHECK(strcmp(BK_textarea_text(v), "oneXtwo") == 0);
  CHECK(BK_textarea_caret_line(v) == 0);

  /* a host replacement closes its forced group: a later unforced edit gets its own step */
  BK_set_str(w, "value", "A");
  g_u = w;
  BK_focus_node(ctx, w);
  CHECK(BK_textarea_replace(w, 0, 1, "B", 1) == 1);
  g_release = 1;
  BK_key_release(ctx, "F8", 0);
  CHECK(strcmp(BK_textarea_text(w), "release") == 0);
  CHECK(BK_undo(ctx) == 1 && strcmp(BK_textarea_text(w), "B") == 0);
  CHECK(BK_undo(ctx) == 1 && strcmp(BK_textarea_text(w), "A") == 0);

  /* a replacement in a growing field refreshes its cached natural height */
  int nat0[2], nat1[2];
  BK_node_natural(g, nat0);
  CHECK(BK_textarea_replace(g, 0, 3, "one\ntwo\nthree", 13) == 1);
  BK_node_natural(g, nat1);
  CHECK(nat1[1] > nat0[1]);

  /* --- random edits against a reference buffer ----------------------------------------- */
  enum { CAP = 8192 };
  static char ref[CAP];
  int ref_len = 0;
  const char *seed = "line0\nline1\n\nline3";
  ref_len = (int)strlen(seed);
  memcpy(ref, seed, (size_t)ref_len + 1);
  BK_set_str(u, "value", ref);
  unsigned state = 123456789u;
  for (int it = 0; it < 20000; it++) {
    state = state * 1103515245u + 12345u;
    const int op = (int)((state >> 16) % 4u);
    state = state * 1103515245u + 12345u;
    const int a = (int)((state >> 8) % (unsigned)(ref_len + 1));
    state = state * 1103515245u + 12345u;
    int b = a + (int)((state >> 8) % 12u);
    if (b > ref_len) {
      b = ref_len;
    }
    if (op == 0) { /* insert */
      char ins[8];
      state = state * 1103515245u + 12345u;
      const int n = (int)((state >> 16) % 5u);
      for (int i = 0; i < n; i++) {
        state = state * 1103515245u + 12345u;
        ins[i] = ((state >> 20) % 7u) == 0 ? '\n' : (char)('a' + ((state >> 8) % 26u));
      }
      ins[n] = 0;
      if (ref_len + n < CAP - 16) {
        memmove(ref + a + n, ref + a, (size_t)(ref_len - a + 1));
        memcpy(ref + a, ins, (size_t)n);
        ref_len += n;
        BK_textarea_insert(u, a, ins);
      }
    }
    else if (op == 1) { /* delete */
      if (b > a) {
        memmove(ref + a, ref + b, (size_t)(ref_len - b + 1));
        ref_len -= b - a;
        BK_textarea_delete(u, a, b);
      }
    }
    else if (op == 2) { /* replace */
      char ins[8];
      state = state * 1103515245u + 12345u;
      const int n = (int)((state >> 16) % 5u);
      for (int i = 0; i < n; i++) {
        state = state * 1103515245u + 12345u;
        ins[i] = ((state >> 20) % 7u) == 0 ? '\n' : (char)('a' + ((state >> 8) % 26u));
      }
      if (ref_len - (b - a) + n < CAP - 16) {
        memmove(ref + a + n, ref + b, (size_t)(ref_len - b + 1));
        memcpy(ref + a, ins, (size_t)n);
        ref_len += n - (b - a);
        BK_textarea_replace(u, a, b, ins, n);
      }
    }
    else { /* whole-value write with a common prefix/suffix */
      char next[CAP];
      state = state * 1103515245u + 12345u;
      const int cut = (int)((state >> 8) % (unsigned)(ref_len + 1));
      int keep = (int)((state >> 24) % 4u);
      if (a > cut) {
        keep = 0;
      }
      int nlen = cut;
      memcpy(next, ref, (size_t)cut);
      state = state * 1103515245u + 12345u;
      for (int i = 0; i < keep; i++) {
        next[nlen++] = ((state >> (i % 16)) % 5u) == 0 ? '\n' : (char)('a' + ((state >> 8) % 26u));
      }
      next[nlen] = 0;
      memcpy(ref, next, (size_t)nlen + 1);
      ref_len = nlen;
      BK_set_str(u, "value", next);
    }
    CHECK(BK_textarea_length(u) == ref_len);
    if (strcmp(BK_textarea_text(u), ref) != 0) {
      CHECK(strcmp(BK_textarea_text(u), ref) == 0);
      break;
    }
    state = state * 1103515245u + 12345u;
    const int c = (int)((state >> 8) % (unsigned)(ref_len + 1));
    BK_textarea_set_caret(u, c);
    CHECK(BK_textarea_caret_line(u) == ref_line(ref, ref_len, c));
    if (g_fail) {
      break;
    }
  }

  BK_context_free(ctx);
  BK_node_free(root);
  if (!g_fail) {
    printf("textarea edit ok\n");
  }
  return g_fail ? 1 : 0;
}
