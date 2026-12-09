//! A textarea's `placeholder` is drawn in grey while it is empty and gone once it holds text.

use blenderui::prelude::*;

struct Area {
    text: &'static str,
    hint: &'static str,
}

impl Render for Area {
    fn render(&mut self, _: &mut Window, _: &mut Context<Self>) -> impl IntoElement {
        rsx! {
            <body style="margin: 0; background: white">
                <textarea id="t" rows="1" style="width: 220px" placeholder={self.hint.to_string()} value={self.text.to_string()} />
            </body>
        }
    }
}

fn shot(cx: &mut App, name: &str, text: &'static str, hint: &'static str) -> Vec<u32> {
    let opts = WindowOptions {
        window_bounds: Some(WindowBounds::Windowed(Bounds { origin: point(px(0.0), px(0.0)), size: size(px(260.0), px(80.0)) })),
        ..Default::default()
    };
    let id = cx.open_window(opts, |_, cx| cx.new(|_| Area { text, hint })).unwrap().id;
    let (w, h, pixels) = cx.draw(id);
    if let Some(dir) = std::env::var_os("BUI_SHOT") {
        let rgba: Vec<u8> = pixels.iter().flat_map(|p| [(p >> 16) as u8, (p >> 8) as u8, *p as u8, 255]).collect();
        let file = std::fs::File::create(std::path::Path::new(&dir).join(format!("{name}.png"))).expect("create png");
        let mut enc = png::Encoder::new(std::io::BufWriter::new(file), w as u32, h as u32);
        enc.set_color(png::ColorType::Rgba);
        enc.set_depth(png::BitDepth::Eight);
        enc.write_header().expect("png").write_image_data(&rgba).expect("png");
    }
    pixels
}

fn differing(a: &[u32], b: &[u32]) -> usize {
    a.iter().zip(b).filter(|(x, y)| x != y).count()
}

#[test]
fn drawn_while_empty_and_hidden_once_typed() {
    Application::headless().run(|cx| {
        let bare = shot(cx, "empty-bare", "", "");
        let hinted = shot(cx, "empty-hinted", "", "Type a message");
        assert!(differing(&bare, &hinted) > 40, "an empty field draws its placeholder ({} pixels differ)", differing(&bare, &hinted));
        let typed = shot(cx, "typed-bare", "hello", "");
        let typed_hinted = shot(cx, "typed-hinted", "hello", "Type a message");
        assert_eq!(differing(&typed, &typed_hinted), 0, "a field with text shows no placeholder");
    });
}
