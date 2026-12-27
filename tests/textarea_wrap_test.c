/* Text area soft wrap: visual rows, logical line numbers, caret affinity and breaks. */

#include <stdio.h>
#include <string.h>

#include "BUI_kit.h"
#include "GPU_raster.h"

static int g_fail = 0;
#define CHECK(c) \
  do { \
    if (!(c)) { \
      printf("FAIL %s:%d: %s\n", __FILE__, __LINE__, #c); \
      g_fail = 1; \
    } \
  } while (0)

enum { W = 320, H = 260 };

int main(void)
{
  /* -- soft wrap: caret affinity at soft breaks and position on the owning row ---------- */
  {
    static const char *long_text =
      "aaaa bbbb cccc dddd eeee ffff gggg hhhh iiii jjjj kkkk llll mmmm nnnn oooo pppp "
      "qqqq rrrr ssss tttt uuuu vvvv wwww xxxx yyyy zzzz "
      "aaaa bbbb cccc dddd eeee ffff gggg hhhh iiii jjjj kkkk llll mmmm nnnn oooo pppp "
      "qqqq rrrr ssss tttt uuuu vvvv wwww xxxx yyyy zzzz";
    BKNode *wroot = BK_node_new("column");
    BKNode *w = BK_node_new("textarea");
    BK_set_num(w, "rows", 6);
    BK_set_num(w, "wrap", 1);
    BK_set_str(w, "value", long_text);
    BK_node_add(wroot, w, -1);
    BKContext *wc = BK_context_new(wroot);
    BuiRaster *wr = BUI_raster_create(W, H);
    BK_render(wc, wr, W, H, 1);
    CHECK(BK_textarea_wrap(w) == 1);
    float wx0, wy0, wh, px, py, ph;
    BK_textarea_pos(w, 0, &wx0, &wy0, &wh);
    const int wlen = BK_textarea_length(w);
    int soft = -1;
    for (int i = 1; i <= wlen; i++) {
      BK_textarea_pos(w, i, &px, &py, &ph);
      if (py > wy0 + 0.5f) {
        soft = i;
        break;
      }
    }
    CHECK(soft > 0);
    /* the wrap breaks at a space: the continuation starts at the word after it */
    CHECK(long_text[soft - 1] == ' ' && long_text[soft] != ' ');
    /* the glyph at a soft break starts the continuation row, on the same left edge */
    BK_textarea_pos(w, soft, &px, &py, &ph);
    CHECK(py > wy0 + 0.5f && py < wy0 + wh * 1.5f);
    CHECK(px >= wx0 - 0.5f && px <= wx0 + 0.5f);
    /* logical line queries: one hard line, wrapped into several rows */
    CHECK(BK_textarea_line_count(w) == 1);
    CHECK(BK_textarea_line_number(w, 0) == 1);
    int visual = 0;
    float row_y = wy0;
    for (int i = 1; i <= wlen; i++) {
      BK_textarea_pos(w, i, &px, &py, &ph);
      if (py > row_y + 0.5f) {
        visual++;
        CHECK(BK_textarea_line_number(w, visual) == 0);
      }
      row_y = py;
    }
    CHECK(visual > 0);
    /* Down from Home (want_x 0) moves onto the continuation row and keeps going */
    BK_focus_node(wc, w);
    BK_key(wc, "", "Home", 0);
    BK_key(wc, "", "Down", 0);
    CHECK(BK_textarea_caret(w) == soft);
    BK_textarea_pos(w, BK_textarea_caret(w), &px, &py, &ph);
    const float yrow1 = py;
    BK_key(wc, "", "Down", 0);
    CHECK(BK_textarea_caret(w) > soft);
    BK_textarea_pos(w, BK_textarea_caret(w), &px, &py, &ph);
    CHECK(py > yrow1 + 0.5f);
    /* Home from mid continuation row stays on that row's start, and Down advances */
    BK_textarea_set_caret(w, soft + 1);
    BK_key(wc, "", "Home", 0);
    CHECK(BK_textarea_caret(w) == soft);
    BK_key(wc, "", "Down", 0);
    CHECK(BK_textarea_caret(w) > soft);
    BK_textarea_pos(w, BK_textarea_caret(w), &px, &py, &ph);
    CHECK(py > yrow1 + 0.5f);
    /* End stops at the soft break of the current row, not the hard line end */
    BK_textarea_set_caret(w, 0);
    BK_key(wc, "", "End", 0);
    CHECK(BK_textarea_caret(w) == soft);
    BK_key(wc, "", "Down", 0);
    CHECK(BK_textarea_caret(w) > soft);
    /* editing a wrapped line keeps the index and the wrap */
    BK_textarea_set_caret(w, 0);
    BK_key(wc, "hi ", "", 0);
    CHECK(strncmp(BK_textarea_text(w), "hi ", 3) == 0 && BK_textarea_line_count(w) == 1);
    CHECK(BK_textarea_caret_line(w) == 0);
    BK_set_num(w, "wrap", 0);
    CHECK(BK_textarea_wrap(w) == 0);
    BK_set_num(w, "wrap", 1);
    CHECK(BK_textarea_wrap(w) == 1);
    BK_context_free(wc);
    BUI_raster_free(wr);
    BK_node_free(wroot);
  }

  /* -- hyphen: Blender breaks a wrapped line after '-' as well as after a space --------- */
  {
    static char text[1024];
    text[0] = 0;
    for (int i = 0; i < 80; i++) {
      strcat(text, "aa-");
    }
    BKNode *hroot = BK_node_new("column");
    BKNode *hw = BK_node_new("textarea");
    BK_set_num(hw, "rows", 6);
    BK_set_num(hw, "wrap", 1);
    BK_set_str(hw, "value", text);
    BK_node_add(hroot, hw, -1);
    BKContext *hc = BK_context_new(hroot);
    BuiRaster *hr = BUI_raster_create(W, H);
    BK_render(hc, hr, W, H, 1);
    const int len = BK_textarea_length(hw);
    float y0, h0, y, h;
    BK_textarea_pos(hw, 0, &y, &y0, &h0);
    float prev_y = y0;
    int breaks = 0;
    for (int i = 1; i <= len; i++) {
      float x;
      BK_textarea_pos(hw, i, &x, &y, &h);
      if (y > prev_y + 0.5f) {
        CHECK(i > 0 && text[i - 1] == '-');
        breaks++;
      }
      prev_y = y;
    }
    CHECK(breaks >= 2);
    BK_context_free(hc);
    BUI_raster_free(hr);
    BK_node_free(hroot);
  }

  if (!g_fail) {
    printf("textarea wrap ok\n");
  }
  return g_fail ? 1 : 0;
}
