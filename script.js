/**
 * ルーレットアプリ用スクリプト
 */

// --- 設定・状態管理 ---
const CONFIG = {
  initialItems: Array.from({ length: 12 }, (_, i) => String(i + 1)), // デフォルト 1-12
  colors: [], // 自動生成
  minDuration: 3000, // 最小回転時間 (ms)
  maxDuration: 5000, // 最大回転時間 (ms)
  rotateOffset: -90 * (Math.PI / 180), // 0度が3時方向なので、-90度して12時方向を基準にする
};

// 状態変数
let state = {
  items: [],
  angle: 0, // 現在の角度 (ラジアン)
  isSpinning: false,
  ctx: null, // Canvas Context
  width: 0, // Canvas Width
  height: 0, // Canvas Height
  centerX: 0,
  centerY: 0,
  radius: 0,
};

// --- DOM要素の取得 ---
const elements = {
  canvas: document.getElementById('wheelCanvas'),
  spinBtn: document.getElementById('spinBtn'),
  itemInput: document.getElementById('itemInput'),
  updateBtn: document.getElementById('updateBtn'),
  resetBtn: document.getElementById('resetBtn'),
  resultText: document.getElementById('resultText'),
};

// --- 初期化処理 ---
function init() {
  // Canvasのセットアップ
  state.ctx = elements.canvas.getContext('2d');

  // イベントリスナー登録
  elements.spinBtn.addEventListener('click', startSpin);
  elements.updateBtn.addEventListener('click', updateItemsFromInput);
  elements.resetBtn.addEventListener('click', resetItems);
  window.addEventListener('resize', resizeCanvas);

  // 初回データセット
  setItems(CONFIG.initialItems);

  // 初回描画
  resizeCanvas();
}

/**
 * アイテムリストを更新し、色と入力欄を同期する
 */
function setItems(newItems) {
  // 空文字を除去してセット
  state.items = newItems.filter((item) => item.trim() !== '');

  if (state.items.length === 0) {
    state.items = ['項目なし'];
  }

  // 色を自動生成 (HSLで虹色に分散)
  CONFIG.colors = state.items.map((_, i) => {
    const hue = i * (360 / state.items.length);
    return `hsl(${hue}, 70%, 60%)`;
  });

  // テキストエリアに反映
  elements.itemInput.value = state.items.join('\n');

  drawWheel();
}

/**
 * テキストエリアの内容からアイテムを更新
 */
function updateItemsFromInput() {
  if (state.isSpinning) return;
  const text = elements.itemInput.value;
  const lines = text.split('\n');
  setItems(lines);
  // 更新時は角度をリセットしない（UX向上）
  elements.resultText.textContent = '結果：セット完了';
}

/**
 * リセット処理
 */
function resetItems() {
  if (state.isSpinning) return;
  setItems(CONFIG.initialItems);
  state.angle = 0;
  drawWheel();
  elements.resultText.textContent = '結果：リセット完了';
}

/**
 * Canvasサイズ調整（Retina対応）
 */
function resizeCanvas() {
  const parent = elements.canvas.parentElement;
  const size = parent.clientWidth;
  const dpr = window.devicePixelRatio || 1;

  // CSS上のサイズ
  elements.canvas.style.width = `${size}px`;
  elements.canvas.style.height = `${size}px`;

  // 内部解像度（DPI考慮）
  elements.canvas.width = size * dpr;
  elements.canvas.height = size * dpr;

  // コンテキストのスケール調整
  state.ctx.scale(dpr, dpr);

  // サイズ情報の保存
  state.width = size;
  state.height = size;
  state.centerX = size / 2;
  state.centerY = size / 2;
  state.radius = size / 2 - 10; // 余白

  drawWheel();
}

/**
 * ルーレット描画（現在の state.angle に基づいて描画）
 */
function drawWheel() {
  const { ctx, centerX, centerY, radius, items, angle } = state;
  const numItems = items.length;
  const arcSize = (2 * Math.PI) / numItems;

  // 画面クリア
  ctx.clearRect(0, 0, state.width, state.height);

  // 盤面の描画保存
  ctx.save();

  // 中心へ移動し、現在のアングル分回転
  ctx.translate(centerX, centerY);
  ctx.rotate(angle);

  for (let i = 0; i < numItems; i++) {
    const startAngle = i * arcSize + CONFIG.rotateOffset;
    const endAngle = (i + 1) * arcSize + CONFIG.rotateOffset;

    // 扇形の描画
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, radius, startAngle, endAngle);
    ctx.fillStyle = CONFIG.colors[i];
    ctx.fill();
    ctx.stroke(); // 境界線

    // 文字の描画
    ctx.save();
    // 文字の配置角度：扇形の中心
    const textAngle = startAngle + arcSize / 2;
    ctx.rotate(textAngle);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 16px Arial';
    // 半径の85%の位置に文字を表示
    ctx.fillText(items[i], radius * 0.85, 0);
    ctx.restore();
  }

  ctx.restore();
}

/**
 * ルーレット回転アニメーション
 */
function startSpin() {
  if (state.isSpinning) return;

  state.isSpinning = true;
  elements.spinBtn.disabled = true;
  elements.resultText.textContent = '結果：抽選中...';

  // 回転時間 (ランダム)
  const duration =
    Math.random() * (CONFIG.maxDuration - CONFIG.minDuration) +
    CONFIG.minDuration;

  // 目標角度計算:
  // 現在の角度 + 最低5回転(10PI) + ランダムな余剰回転
  const currentAngle = state.angle;
  const extraSpins = 5 * (2 * Math.PI); // 5回転
  const randomStop = Math.random() * (2 * Math.PI); // ランダム位置
  const targetAngle = currentAngle + extraSpins + randomStop;

  const startTime = performance.now();

  function animate(currentTime) {
    const elapsedTime = currentTime - startTime;

    if (elapsedTime < duration) {
      // イージング計算 (Ease Out Quart: 最初は速く、最後はゆっくり)
      // t は 0 から 1 へ進む進行度
      const t = elapsedTime / duration;
      const easeOut = 1 - Math.pow(1 - t, 4);

      // 現在の角度を更新
      state.angle = currentAngle + (targetAngle - currentAngle) * easeOut;

      drawWheel();
      requestAnimationFrame(animate);
    } else {
      // アニメーション終了
      state.angle = targetAngle;
      drawWheel();
      finishSpin();
    }
  }

  requestAnimationFrame(animate);
}

/**
 * 回転終了後の処理・結果判定
 */
function finishSpin() {
  state.isSpinning = false;
  elements.spinBtn.disabled = false;

  // 結果の計算
  // Canvasの回転角度を 0～2PI に正規化
  const normalizedAngle = state.angle % (2 * Math.PI);

  // 逆回転させてインデックスを特定
  // 0度(3時)の位置から、ポインター(12時)の位置までのズレを考慮
  // ポインターは固定で、盤面が回転している
  const arcSize = (2 * Math.PI) / state.items.length;

  // 現在の盤面の角度から、12時の位置にあるアイテムのインデックスを計算
  // 基本のオフセット(-90度)を引くことで0度基準に戻して計算
  let index = Math.floor(
    (2 * Math.PI - (normalizedAngle % (2 * Math.PI))) / arcSize
  );

  // インデックスが範囲外にならないよう調整
  index = index % state.items.length;

  const winner = state.items[index];
  elements.resultText.textContent = `結果：${winner}`;
}

// 実行開始
init();
