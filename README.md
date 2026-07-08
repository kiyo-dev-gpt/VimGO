# VimGO

Vim風コマンドでカーソルを動かして着手する、スマホファーストの囲碁アプリMVPです。

「囲碁を楽しんでいたら、Vimが好きになっていた。」をコンセプトに、スマホ囲碁で起きやすい置きミスを減らしながら、自然に `hjkl` や数字付き移動に慣れる体験を目指しています。

## Features

- 詰碁モード
- 4路盤 / 9路盤 / 13路盤 / 19路盤
- Vim風移動コマンド
- 現在カーソルからの相対コマンド表示
- スマホ向けの下部コマンド入力
- コマンド履歴
- 成長ログ
- シロクロ先生によるヒント表示

## Controls

- `h` `j` `k` `l`: 左、下、上、右へ移動
- `5j` `3l`: 数字付き移動
- `0`: 行の左端へ移動
- `$`: 行の右端へ移動
- `` ` ``: 現在行の最初の石へ移動
- `w` / `b`: 次 / 前の石へジャンプ
- `gg`: 左上隅へ移動
- `G`: 左下隅へ移動
- `Enter` または「置く」: 着手
- `相対ON/OFF`: 現在カーソルから各交点までの移動コマンド表示を切り替え

## Run Locally

```bash
python -m http.server 4173
```

Then open:

```text
http://localhost:4173/
```

## GitHub Pages

This app is a static site. You can publish it with GitHub Pages by selecting the repository's default branch and root directory as the Pages source.

## License

MIT License. See [LICENSE](./LICENSE).
