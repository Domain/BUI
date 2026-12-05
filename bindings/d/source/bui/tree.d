/* Tree-view items and the "tree" node operations.
 *
 * Items are reference-counted by the kit, exactly like nodes: adding a child
 * or making an item a root roots its D wrapper. `TreeItem.free` therefore does
 * nothing while the item is attached; clear the parent (or replace the tree's
 * roots) first.
 *
 * SPDX-License-Identifier: GPL-2.0-or-later
 */
module bui.tree;

import bui.context : Context;
import bui.errors : BuiException;
import bui.gpu : BuiRaster;
import bui.internal.refs : ensureRefHooks, refCount;
import bui.internal.util : cslice, cstr;
import bui.kit;
import bui.node : Node;
import bui.raster : Raster;
import std.conv : to;

/// One row of a tree view.
final class TreeItem {
    /// The C handle, for calls into the raw `bui.kit` API.
    BKTreeItem* handle;

    private {
        bool owned;
    }

    /// A row with `label` and an icon id (`BK_icon_id`).
    this(string label, int icon = 0) {
        ensureRefHooks();
        handle = BK_tree_item_new(cstr(label), icon);
        if (handle is null) {
            throw new BuiException("TreeItem", "allocation failed");
        }
        owned = true;
        BK_tree_item_set_ref(handle, cast(void*) this);
    }

    package this(BKTreeItem* existing, bool owned) {
        handle = existing;
        this.owned = owned;
        if (owned) {
            BK_tree_item_set_ref(handle, cast(void*) this);
        }
    }

    ~this() {
        free();
    }

    /// Free an item no parent or tree holds; replace the tree's roots first.
    void free() {
        if (handle is null || !owned || refCount(cast(void*) this) != 0) {
            return;
        }
        BK_tree_item_set_ref(handle, null);
        BK_tree_item_free(handle);
        handle = null;
    }

    /// The parent row, or null for a root.
    TreeItem parent() {
        return handle is null ? null : wrapTreeItem(BK_tree_item_parent(handle));
    }

    /// Add `child`; returns it for chaining.
    TreeItem add(TreeItem child) {
        if (child is null || child.handle is null) {
            throw new BuiException("TreeItem.add", "no child");
        }
        if (BK_tree_item_parent(child.handle) !is null) {
            throw new BuiException("TreeItem.add", "the child already has a parent");
        }
        for (auto h = handle; h !is null; h = BK_tree_item_parent(h)) {
            if (h is child.handle) {
                throw new BuiException("TreeItem.add", "an item cannot contain itself");
            }
        }
        BK_tree_item_add(handle, child.handle);
        return child;
    }

    /// Drop every child; their wrappers stay valid and detached.
    void clear() {
        BK_tree_item_clear(handle);
    }

    /// Set an item flag: "expanded", "marked", "icon", "toggle0".."toggle31".
    TreeItem set(string key, double value) {
        BK_tree_item_set(handle, cstr(key), value);
        return this;
    }

    /// Read an item flag.
    double get(string key) const {
        return BK_tree_item_get(handle, cstr(key));
    }

    /// The row text.
    string label() const {
        return cslice(BK_tree_item_label(handle)).idup;
    }

    /// Replace the row text.
    void label(string text) {
        BK_tree_item_set_label(handle, cstr(text));
    }

    /// The icon id (`BK_icon_id`).
    int icon() const {
        return cast(int) get("icon");
    }

    /// Replace the icon.
    void icon(int value) {
        set("icon", value);
    }

    /// Non-zero while the row is expanded.
    bool expanded() const {
        return get("expanded") != 0;
    }

    /// Expand or collapse the row.
    void expanded(bool on) {
        set("expanded", on ? 1 : 0);
    }

    /// Non-zero while the row is marked.
    bool marked() const {
        return get("marked") != 0;
    }

    /// Mark the row.
    void marked(bool on) {
        set("marked", on ? 1 : 0);
    }

    /// A toggle-column bit.
    bool toggle(int bit) const {
        return get("toggle" ~ bit.to!string) != 0;
    }

    /// Set a toggle-column bit.
    void toggle(int bit, bool on) {
        set("toggle" ~ bit.to!string, on ? 1 : 0);
    }

    /// Column values for a multi-column tree.
    void setValues(const(char)[][] values) {
        auto ptrs = new const(char)*[values.length];
        foreach (i, value; values) {
            ptrs[i] = cstr(value);
        }
        BK_tree_item_set_values(handle, ptrs.ptr, cast(int) values.length);
    }

    int childCount() const {
        return BK_tree_item_child_count(handle);
    }

    /// Child `i`; a borrowed wrapper when the kit has no D one.
    TreeItem child(int i) const {
        return wrapTreeItem(BK_tree_item_child(handle, i));
    }
}

/// Wrap a C item: the existing wrapper when there is one, else a borrowed one.
package TreeItem wrapTreeItem(BKTreeItem* item) {
    if (item is null) {
        return null;
    }
    if (auto ref_ = BK_tree_item_ref(item)) {
        return cast(TreeItem) ref_;
    }
    return new TreeItem(item, false);
}

/// Replace a tree's root rows; the kit retains their references.
void setRoots(Node tree, TreeItem[] roots) {
    auto ptrs = new BKTreeItem*[roots.length];
    foreach (i, root; roots) {
        if (root is null || root.handle is null) {
            throw new BuiException("Tree.setRoots", "null root");
        }
        ptrs[i] = root.handle;
    }
    BK_tree_set_roots(handle(tree, "setRoots"), ptrs.ptr, cast(int) roots.length);
}

/// The selected row, if any.
TreeItem selected(Node tree) {
    return wrapTreeItem(BK_tree_selected(handle(tree, "selected")));
}

/// Select a row; null clears the selection.
void select(Node tree, TreeItem item) {
    BK_tree_select(handle(tree, "select"), item is null ? null : item.handle);
}

/// Number of visible rows.
int rowCount(Node tree) {
    return BK_tree_row_count(handle(tree, "rowCount"));
}

/// The item shown at `row`.
TreeItem rowItem(Node tree, int row) {
    return wrapTreeItem(BK_tree_row(handle(tree, "row"), row));
}

/// Rect (x, y, w, h) of `row`.
int[4] rowRect(Node tree, int row) {
    int[4] rect;
    BK_tree_row_rect(handle(tree, "rowRect"), row, rect.ptr);
    return rect;
}

/// Which of a row's two marks a `RowIconHandler` is drawing.
enum RowIconPart {
    disclosure = 0, /// the expander, on rows that have children
    item = 1, /// the item's own icon
}

/// One mark of one row, given to a `RowIconHandler` as it is drawn.
struct RowIcon {
    TreeItem item; /// the row
    int part; /// `RowIconPart`
    int icon; /// the id (`BK_icon_id`) the kit would have drawn
    float cx; /// the mark's centre, in the tree's pixels
    float cy;
    float size; /// the square the mark fits in
    ubyte[4] color; /// the row's ink, straight alpha
    bool selected; /// the row is the tree's selected one
    Raster raster; /// draw here; valid only during the call
}

/// The host's pen for a tree's row marks.
alias RowIconHandler = void delegate(RowIcon mark);

private final class RowIconSink {
    RowIconHandler draw;
    Raster raster;
    BKNode* node;

    private static extern(C) void callback(void* data, const(BKRowIcon)* mark) {
        auto self = cast(RowIconSink) data;
        if (self is null || self.draw is null) {
            return;
        }
        if (self.raster is null) {
            self.raster = new Raster(cast(BuiRaster*) mark.raster, false);
        }
        else {
            // The frame's target is mutable; only the description is const.
            self.raster.handle = cast(BuiRaster*) mark.raster;
        }
        RowIcon at;
        at.item = wrapTreeItem(cast(BKTreeItem*) mark.item);
        at.part = mark.part;
        at.icon = mark.icon;
        at.cx = mark.cx;
        at.cy = mark.cy;
        at.size = mark.size;
        foreach (i, channel; mark.color) {
            at.color[i] = channel;
        }
        at.selected = mark.selected != 0;
        at.raster = self.raster;
        try {
            self.draw(at);
        }
        catch (Throwable e) {
            // Never unwind through the kit's frame: check() rethrows for the host.
            if (auto ctx = Context.contextAt(BK_node_context(self.node))) {
                ctx.store(e);
            }
        }
    }
}

/// Draw the marks of `tree`'s rows with `draw`; null hands them back to the
/// kit's own icons.
///
/// The kit still lays the rows out and still writes the labels - only the two
/// marks differ - so a handler may draw whatever it likes, but must not throw:
/// it runs inside the kit's frame.
void setRowIcon(Node tree, RowIconHandler draw) {
    auto h = handle(tree, "setRowIcon");
    auto sink = cast(RowIconSink) tree.attachedObject();
    if (draw is null) {
        BK_tree_set_row_icon(h, null, null);
        tree.attachObject(null);
        return;
    }
    // One sink per tree, on the node's owner: re-registering replaces the old
    // handler instead of keeping every one ever installed alive.
    if (sink is null) {
        sink = new RowIconSink();
        sink.node = h;
    }
    sink.draw = draw;
    BK_tree_set_row_icon(h, &RowIconSink.callback, cast(void*) sink);
    tree.attachObject(sink);
}

private BKNode* handle(Node tree, string operation) {
    if (tree is null || tree.handle is null) {
        throw new BuiException("Tree." ~ operation, "no tree node");
    }
    if (cslice(BK_node_type(tree.handle)) != "tree") {
        throw new BuiException("Tree." ~ operation, "not a tree node");
    }
    return tree.handle;
}
