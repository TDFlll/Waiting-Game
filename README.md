# ロロの小さな卓園 / Lolo’s Little Garden

待ち時間を、ちょっと面白く。ゲーム・卓上ツール・観察を楽しむ小さな遊び場です。公開URLとGitHubリポジトリ名は従来のままです。

## Files

```text
waiting-games/
├─ index.html
├─ manifest.webmanifest
├─ service-worker.js
├─ offline-manifest.json
├─ offline-manager.js
├─ offline.html
├─ icons/
│  ├─ icon.svg
│  ├─ maskable.svg
│  ├─ apple-touch-icon.png
│  ├─ icon-192.png
│  └─ icon-512.png
├─ assets/lolo-takuen-banner.png
├─ games/
│  ├─ shapes.html
│  ├─ dice.html
│  ├─ cards.html
│  ├─ auction.html
│  ├─ robots.html
│  ├─ escape.html
│  ├─ line.html
│  ├─ helper.html
│  ├─ sand-monument.html
│  ├─ sand-art.html
│  ├─ draw.html
│  ├─ derby.html
│  ├─ memory-line.html
│  ├─ shift.html
│  ├─ words.html
│  ├─ aquarium.html
│  ├─ toybox.html
│  └─ music.html
├─ Waiting_Music_THIRD_PARTY_NOTICES.md
└─ README.md
```

## Included Versions

- `games/shapes.html` from `waiting_shapes_v0_8_1_c1.html`
- `games/dice.html` v0.4.1 (large pip dice, unified per-throw actual/declared results, four-line outcome explanations, full match history, RESET to title, private CHEAT points with independent starting-point and round-loss options, default-ON three-ones score of 20)
- `games/cards.html` v0.6.18 / V1.3 (MAGIC draw-and-return grants one AP up to four, five-card opening hands with at least one monster, chronological bottom-only game log and order-preserving handoff summaries, independently toggled and combinable CPU bonuses: one star monster ATK +1, two stars AP +1, three stars turn-start draw +1, unified field-entry effects, permanent banishing, graveyard evolution and necromancer ATK boost, faith recovery to hand, free MAGIC at one life, hand/field/grave inspection during choices, field-exit ATK and golem counter resets, escape ritual returning both lane monsters with conditional draws, reserved damage-hit feedback, timed life-loss result log, persistent turn handoff summary, individual decks and graves, card catalog)
- `games/auction.html` from `waiting_auction_v0.1_UI16.html`
- `games/robots.html` v4.9 (shared player-count-plus-two ability offers, duplicate abilities with stacked effects and charges, final-result title return with retained settings)
- `games/escape.html` from `waiting_escape_prototype_v0_20.html`
- `games/line.html` v2.3.2 from `Waiting_Line_DEMO_v2.2.html` (launcher and CPU integration)
- `games/helper.html` v1.10 (all dice and coin use independent 1000ms 3D motion; dedicated D3/D4/D8/D10/D12/D20/D100 polyhedra, readable coin sides, unchanged D6 camera, original outcome RNG and history schema, interruption-safe completion, distinct tab colors, sequential counter calculator with live preview and one-decimal confirmation, counter deletion confirmation, names derived from the last displayed uppercase suffix and cancellable multi-counter copying with names advanced from each selected source; SCORE/TIMER unchanged; embedded SAND tab with Sand Monument v0.5 and Sand Art v0.10, resizable vertical/horizontal dual-tool view (20–80%, separately saved ratios, independent scrolling, per-tool 40–150% or automatic zoom and height-aware sand fitting, compact two-row split toolbar, dark iframe backgrounds and internal-only sand scaling); optional 5-minute sand-art screen saver excluding TIMER, auto flip and random palette transitions, offline resources included)
- `games/draw.html` from `Waiting_Draw_v0.2.5_import_export.html`
- `games/derby.html` v0.13 (WAITING DERBY; Free Open / Randm Open, opening-player selection, final board/results, public reveal cards at handoff)
- `games/memory-line.html` from `Waiting_Memory_Line_v0.8.html` (shared player names and launcher return links)
- `games/shift.html` v0.11.0 (two-player or EASY/NOMAL CPU opponents; NOMAL uses three-ply selective search and one deliberate mistake on its first turn at/after global move 30; wall/free and master support, human-turn undo, saved difficulty, shared player names and confirmed launcher return)
- `games/words.html` v1.2 (eight expanded 50-entry categories, embedded word dictionary, category selection, history and offline topic generation)
- `games/aquarium.html` v1.5.2 (single-player pixel aquarium; 28 species, original creatures, feeding, 18 decoration types with category filters and density controls, personalities, rare actions, observation mode, local autosave and JSON backup; optional online Wikimedia photos retain their authors and licenses)
- `games/toybox.html` v0.5 (Waiting Toy Box 01 / おかたづけ; KIDS category, nine sorting modes, two-stage challenge, tap/drag controls and locally saved top-three times)
- `games/music.html` v1.1.4 (8 instruments, 94 embedded recordings, manual performance, chords/arpeggios and AUTO accompaniment, 30 drum patterns, 20 beginner piano SONG exercises with scrolling score and count-in, lazy-loaded audio banks, offline support)
- `index.html` Launcher v0.6（通常／コンパクト、時間フィルター、お気に入り、問い合わせ）

## Offline Use

The launcher includes a PWA/offline manager for GitHub Pages.

1. Open the published site while online.
2. Open `オフラインDL` below the game list, then tap `全ゲームを一括ダウンロード`.
3. Wait until the status says the download is complete.
4. Use `状態更新` to confirm each game shows `保存済み`.
5. On iPhone, add the site to the Home Screen after saving if you want app-like startup.

`更新確認` reloads `offline-manifest.json` and compares each saved game independently (version and content revision). Old caches are migrated newest-first, and deleted only after successful migration. Game save data and user preferences are untouched.
`一括更新` downloads the current offline bundle again.

## Notes

- The launcher `PLAY` buttons open the fixed game paths above.
- Each game has a `← GAMES` link back to `../index.html`. Waiting Draw keeps this link in its left main menu so it does not cover the canvas, and waits for pending saves before returning.
- Games include launcher return links; multiplayer games share player-name integration.
- WAITING WORDS is a topic-generation tool with 30 categories and 1,104 dictionary entries (1,098 distinct words). It draws 1–5 words, avoids repeated words across categories and saved draw history, and keeps its original `waiting-words-v1` settings/history key. Country, food, hobby, animal, fruit, play, tool and drink categories each contain 50 entries. The 144 additions do not duplicate any existing entry; other categories retain their original 32 entries.
- All launcher return links require a YES/NO confirmation, including on game title screens. NO or Escape keeps the current screen; DRAW still saves pending edits before leaving after YES.
- Each game's top-right オプション button contains the display-size controls, usable during a match. TOP has no display-size controls but still reflects the shared preference. Automatic mode uses 100% on phones and 125–150% on tablet-sized screens; manual mode supports 75–175% and a 100% reset. The preference persists locally. DRAW keeps drawing coordinates and data unchanged. DERBY automatic reveals and the SHAPES turn timer pause while these options are open.
- CARDS, SHAPES, DICE, ROBOTS, LINE, MEMORY LINE, SHIFT and DERBY ask for a manually selected or randomly drawn opening player at game start. CPU can go first in supported games; ROBOTS selects the first command-input player. DERBY result screens retain the final board and all six horses' scores and placings, including disqualifications.
- Waiting Line v2.3.2 preserves the v2.2 rules, adds shared names and a confirmed return to GAMES during a match, and corrects the rules text to describe simultaneous scoring for both players. Turn snapshots preserve the non-existent cells of the walls board when undoing. It is included in the launcher filters, random selection, and offline downloads. VS CPU provides standard difficulty for one human (P1) against CPU (P2). With private multipliers, the AI receives only its own multipliers and a neutral estimate for the opponent. CPU mode undo restores the previous human decision, including later CPU actions.
- The project is ready to upload to a GitHub Pages repository root.
- All current games are single-file local HTML files. Waiting Aquarium works offline with embedded pixel art; its optional Wikimedia Commons photos require a network connection and fall back to pixel art on failure. Photo authors, source pages, and individual licenses are listed inside the game. Those third-party photos retain their own licenses.
- Offline Cache Storage is separate from each game's `localStorage` save data. Updating the offline cache does not clear existing in-game saves.
- Browser storage is not permanent. iOS Safari and Home Screen apps can manage storage separately, so save/download in the same browser or Home Screen app you plan to use offline.
- If the first offline save says the Service Worker is not ready, reload the launcher once and run the download again.

## Waiting Draw

WAITING DRAW v0.2.5をツール一覧とオフライン保存対象に追加しています。ノートはIndexedDB（`waiting-draw-v01`）に自動保存します。JSONの`waiting-draw`形式・version 1を維持し、元の共有シート・コピー・ダウンロード・ファイル／貼り付け復元を利用できます。別アプリや別ブラウザのノートは、JSONの書き出しと復元で移してください。オフライン用HTMLの更新でノートを消去しません。

## CPU戦の検証

Waiting Line v2.3.2では4隅・4壁とも、到達時に両プレイヤーが「順位の基礎点 × 各自の色倍率」で得点することを画面に明記しています。得点欄にはプレイヤー名を表示し、倍率公開時には両者の計算式も表示します。非公開時は式を隠します。

Waiting Lineの回帰テストは `node --test tests/line-cpu.test.cjs` で実行できます（追加パッケージ不要）。秘密倍率へのアクセス制限、配置・回転P、同時ゴールの順位選択、巻き戻し、予約動作の取消、先後交代、3ラウンドの集計を検証します。

## License

© 2026 TDFlll. All Rights Reserved.

Waiting Game is free to play for personal, non-commercial use. Offline downloads are permitted only through the official website's download feature for use on your own device. Sharing the official website URL is permitted.

Unauthorized copying, redistribution (including sharing downloaded offline files), publication of modified versions, and commercial use are prohibited, except where applicable law permits or the copyright holder expressly authorizes them.

See [LICENSE](LICENSE) for the full terms. This is a custom license, not an open-source license.

## Waiting Derby

The title offers Start, Options, and Quit (return to the game launcher). Options selects Free Open (manual card choice) or Randm Open (one random face-down card every five seconds). In Randm Open, the current player presses Stop to freeze the board and buy one private ticket, then passes the device. Cancelling resumes automatic opening after five seconds; rules, ticket review, handoffs, and hidden pages pause it. At nine revealed effect cards, final purchases begin with the last card still hidden. Existing ticket limits, odds, and two-round scoring remain in effect.

Run `node --test tests/derby-open-modes.test.cjs` for timer, purchase, handoff, cancellation, and Free Open regression checks.

## Waiting Shift

Waiting Shift v0.11.0 includes shared player names, a confirmed return to GAMES during a match, and offline downloads. The supplied wall/free rules, master object, slide animation, undo, and victory conditions are preserved. Run `node --test tests/shift.test.cjs` for selection rules, segment shifts, master movement, wins, and draws.

## Waiting Memory Line

Waiting Memory Line v0.8 retains shared player names, selectable or random starters, undo, and the optional first-player double-three restriction. Normal mode wins with five owned pieces. Advanced adds four automatic win conditions (five of one color, five of one shape, five different colors, five different shapes); advanced + additionally requires at least three owned pieces in the five-piece line containing the newly placed piece. A mixed line that does not qualify can be extended on a later turn. CALL and its penalty are removed. End-of-game tiles reveal ownership and the winning line; tap the screen to replay, return to title, or examine the board.

Run `node --test tests/memory-line.test.cjs` for placement, hand refill, undo, automatic wins, advanced + ownership thresholds and continuation, full-board draws, result commands, and basic double-three boundaries. The double-three implementation is the supplied six-cell-window rule, not a verified full Renju rules engine.

## Waiting Aquarium

Waiting Aquarium v1.5.2は1人用の箱庭・観察ゲームです。提供HTMLのゲーム本体と保存形式を維持し、TOP・4セクションのルール・表示サイズ・確認付きTOP復帰・オフラインDLに統合しています。v1.5.2の水中装飾・飾り分類・配置設定・珍しい動きも利用できます。v0.12の水槽の移行を確認しています。水槽の保存キーは `waiting-aquarium.tank.v1` のままです。写真の出典・作者・ライセンスはゲーム内「写真の出典」に表示され、サイトの独自ライセンスとは別に適用されます。

ブラウザ検証: `node tests/browser/aquarium.cjs`（開発環境のPlaywrightとEdgeが必要です。Playwrightが別の場所にある場合は `WG_PLAYWRIGHT_MODULE` でモジュールの絶対パスを指定）。v0.12保存データの移行、18種の飾り・分類、配置と珍しい動きの設定保存、28種の追加、30匹・24装飾の上限、オリジナル生物、観察モード、JSON書き出し・復元、不正ファイル拒否、クリア・リセットの確認、空水槽の再読込、写真取得失敗時の代替表示、携帯・タブレット・PCの表示倍率、Service Worker経由のオフライン操作を確認します。

## KIDS

TOPの独立した「KIDS」カテゴリに、Waiting Toy Box 01「おかたづけ」v0.5を追加しています。既存作品の分類は維持し、時間フィルターとRANDOMは新作も対象にします。Toy Boxは3〜6歳を目安にした1人用・無音の分類ゲームです。9つの通常モードと2ステージのちゃれんじを収録しています。ちゃれんじ記録は元の `waitingToyBox.challenge.v1` キーに保存し、途中の盤面は保存しません。

Toy Boxの検証は `node --test tests/toybox.test.cjs`（通常9モード、100通りの乱数配置でのちゃれんじ詰み防止、保存記録）と `node tests/browser/toybox.cjs`（PlaywrightとEdge、必要に応じて `WG_PLAYWRIGHT_MODULE` 指定）で実行できます。ブラウザ検証ではカテゴリ・時間フィルター、正誤判定、通常9モードとちゃれんじの完走、記録復元、100/150%のドラッグ、画面幅と倍率、TOP復帰確認、オフライン操作、保存機能が使えない環境での継続を確認します。提供HTMLのゲーム本体を維持し、拡大時のドラッグ表示位置だけ共通表示設定に合わせて補正しています。

## Waiting Music

Waiting Music v1.0は、動作確認済みv0.6を正式公開した音楽ツールです。8種類の楽器、AUTO伴奏・メトロノーム、同時演奏に対応します。録音音源はHTMLに内蔵され、外部音源の取得は不要です。音源にはCC BY 3.0またはCC0 1.0が適用され、独自アプリ本体の利用条件とは区別されます。詳細は [第三者音源ライセンス](Waiting_Music_THIRD_PARTY_NOTICES.md) とゲーム内「音源・ライセンス」を参照してください。

 v1.0.1：ハンドパンの打面内側は固定の澄んだテイク、外周15%は短い減衰と高域通過フィルターを適用した軽い打音。AUTOは澄んだテイクのみ使用。F4・A4・B♭4は同じCC0録音集から基音が明瞭なテイクに交換しました。

v1.0.2：ドラムの手動演奏に低遅延の音声経路を追加。連打時の発光、打面周辺のタッチ判定、なぞり演奏、音声再開時の打音を改善しました。録音音源・AUTOパターンは変更していません。

v1.0.3〜v1.0.5：ウクレレの左側にストラム・打音、右側にコードを配置。9コード×3セットを登録・保存・切替でき、85種類から選択可能です。数字1〜9でコード、Q/W/Eで下・上ストラムと打音、A/S/D/Fで各弦を演奏できます。

v1.1.0〜v1.1.4：ピアノのSONGモードに初心者向け20曲（古い楽譜を出典とする単旋律の練習用編曲・抜粋）と流れる楽譜、DEMO・GUIDE・PRACTICE・PLAYを追加。PRACTICEとPLAYの開始時は2拍子を2小節、3・4拍子を1小節カウントします。内蔵録音音源は変更していません。

## Launcher v0.6 — release maintenance

- offline-manifest.json is the shared source for UPDATE and offline version display. Game names match the launcher; stable IDs and game URLs are unchanged.
- The manifest records the Git blob-based content revision of each game and its dependencies. A change to HTML or a dependency needs a revision refresh.
- After updating a game, change its display version/notes in the manifest, run node scripts/check-release.cjs --refresh, and run node scripts/check-release.cjs && node --test tests/*.test.cjs. The checks validate all launcher paths, names, time filters, referenced files and revision hashes.
- Older cached games without reliable revision metadata are marked for update once. The update process does not clear localStorage or IndexedDB. The contact email subject stays unchanged for the existing report workflow.

## 公開リポジトリのプライバシー確認

- GitHubのメール設定にある「Keep my email addresses private」「Block command line pushes that expose my email」を有効にし、Gitの author/committer に GitHub 発行の noreply アドレスを指定してください。
- GitHubのSecret Protection / Push protectionを有効にしてください。認証情報、個人メール、実際のお問い合わせ内容、業務資料をコミットしないでください。
- 変更前: `node scripts/check-privacy.cjs`。コミット後のPush前: `node scripts/check-privacy.cjs --commits <base-sha> <head-sha>`。追加した自動チェックは新規コミットと現行ファイルを検査し、異常時はPagesへのデプロイを停止します。
- この検査はパターンベースの補助で、既に公開された内容を消したり、すべての機密情報を検出したりするものではありません。GitHubのPush protectionと公開前の目視確認を併用してください。

## 共通ゲームナビゲーション

全16タイトルの「← GAME」と共通「オプション」は上部の同じ位置に配置します。個別ゲームの設定・ルールはそのままです。新しいタイトルを追加した際は、既存のホームリンクと表示設定スクリプトを移植してマニフェストに登録し、`node scripts/sync-game-navigation.cjs` を実行してください。共通ナビの欠落・不一致はリリースおよびPages配信のチェックで検出します。
