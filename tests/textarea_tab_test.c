/* Text area tab width affects caret positions and hit-testing.
 *
 * SPDX-License-Identifier: GPL-2.0-or-later */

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
  BKNode *root = BK_node_new("column");
  BKNode *area = BK_node_new("textarea");
  BK_set_num(area, "rows", 5);
  BK_set_str(area, "value", "\tab");
  BK_node_add(root, area, -1);

  BKContext *ctx = BK_context_new(root);
  BuiRaster *raster = BUI_raster_create(W, H);
  BK_render(ctx, raster, W, H, 1);

  CHECK(BK_textarea_tab_size(area) == 4);

  float x0, x1, y, h;
  BK_textarea_pos(area, 0, &x0, &y, &h);
  BK_textarea_set_tab_size(area, 2);
  BK_textarea_pos(area, 1, &x1, &y, &h);
  const float gap2 = x1 - x0;
  CHECK(gap2 > 0.0f);

  BK_textarea_set_tab_size(area, 8);
  BK_textarea_pos(area, 1, &x1, &y, &h);
  const float gap8 = x1 - x0;
  CHECK(gap8 > gap2 * 3.5f && gap8 < gap2 * 4.5f);

  const int cy = (int)(y + h * 0.5f);
  const float mid = x0 + gap8 * 0.5f;
  CHECK(BK_textarea_index_at(area, (int)(mid - gap8 * 0.1f), cy) == 0);
  CHECK(BK_textarea_index_at(area, (int)(mid + gap8 * 0.1f), cy) == 1);

  BK_set_str(area, "value", "a\tb");
  BK_textarea_set_tab_size(area, 4);
  float xa, xb;
  BK_textarea_pos(area, 1, &xa, &y, &h);
  BK_textarea_pos(area, 2, &xb, &y, &h);
  const float gap4 = xb - xa;
  CHECK(gap4 > 0.0f);
  BK_textarea_set_tab_size(area, 8);
  BK_textarea_pos(area, 2, &xb, &y, &h);
  const float gapAfterText = xb - xa;
  CHECK(gapAfterText > gap4 * 1.5f && gapAfterText < gap4 * 2.5f);

  BK_textarea_set_tab_size(area, 0);
  CHECK(BK_textarea_tab_size(area) == 1);
  BK_textarea_set_tab_size(area, 99);
  CHECK(BK_textarea_tab_size(area) == 16);

  BK_context_free(ctx);
  BUI_raster_free(raster);
  BK_node_free(root);
  return g_fail ? 1 : 0;
}