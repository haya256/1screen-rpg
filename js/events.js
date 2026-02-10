// ===== events.js - NPC Dialogue, Shops, Quest Flags, Ending =====

// NPC dialogue based on position (30-row map)
function talkToNPC(x, y) {
  // Castle NPCs (row 22-29)
  if (y >= 22 && y <= 29) {
    if (y === 24 && x === 34) {
      showMessage('ここは はじまりのしろ だ。\nまおうを たおして せかいに へいわを！');
    } else if (y === 24 && x === 37) {
      showMessage('きたに すすむと まちが ある。\nまずは そうびを ととのえよう。');
    } else if (y === 27) {
      showMessage('きをつけて いってらっしゃい！\nやくそうは おわすれなく。');
    } else if (y === 28) {
      showMessage('このあたりは スライムが でるぞ。\nレベルあげに ちょうどいい。');
    } else {
      showMessage('がんばれ ゆうしゃよ！');
    }
    return;
  }

  // Town NPCs (row 15-21)
  if (y >= 15 && y <= 21) {
    // Left building (shop) NPCs
    if (x >= 14 && x <= 24) {
      if (y === 18 && x === 19) {
        showMessage('ここは ぶきと ぼうぐの みせだ。\nエスケープキーで メニューをひらけるぞ。');
      } else if (y === 18 && x === 22) {
        showMessage('つよい ぶきが あれば\nたたかいが らくになる。');
      } else {
        showMessage('いらっしゃい！');
      }
    }
    // Right building NPCs
    else if (x >= 38 && x <= 54) {
      if (y === 18 && x === 45) {
        // Elder
        if (!player.flags.bridge_key) {
          showMessages([
            'わしは このまちの ちょうろうじゃ。',
            'きたのかわに かかるはしは\nカギがないと わたれぬ。',
            'はしのカギを さずけよう。',
          ], () => {
            player.flags.bridge_key = true;
            addItem('bridge_key', 1);
            playSE('item_get');
            showMessage('はしのカギを てにいれた！');
          });
        } else {
          showMessage('はしのカギは もう もっておるな。\nきたの やまを こえて まおうのしろへ むかえ。');
        }
      } else if (y === 18 && x === 48) {
        showMessage('やまには フィジカルAIが でるらしい。\nきをつけるんだぞ。');
      } else if (y === 18 && x === 51) {
        if (player.flags.dragon_defeated) {
          showMessage('ドラゴンを たおしたのか！\nすごいぞ ゆうしゃ！');
        } else {
          showMessage('やまのどうくつに ドラゴンが\nいるという うわさだ…');
        }
      } else {
        showMessage('きたに いくほど てきが つよくなるぞ。');
      }
    }
    // Field NPC near town
    else if (y === 16) {
      showMessage('ひだりの たてものは ぶきや、\nみぎの たてものには ちょうろうが いるぞ。');
    }
    else {
      showMessage('よい たびを！');
    }
    return;
  }

  // Forest/River NPCs (row 9-14)
  if (y >= 9 && y <= 14) {
    if (y === 14) {
      if (x < 40) {
        showMessage('このさきの かわを わたるには\nはしのカギが ひつよう だ。');
      } else {
        showMessage('はしを わたったら もりに きをつけろ。\nモンスターが つよくなる。');
      }
    } else {
      showMessage('きを つけろ！ このあたりは\nモンスターが うようよ いるぞ。');
    }
    return;
  }

  // Mountain/Cave NPCs (row 4-8)
  if (y >= 4 && y <= 8) {
    if (y === 6) {
      showMessage('ここは やまの どうくつだ。\nおくに ドラゴンが いるらしい…');
    } else if (y === 8) {
      showMessage('どうくつの なかに\nでんせつのぶきが あるという うわさだ。');
    } else {
      showMessage('まおうのしろは もうすぐだ。\nじゅんびは いいか？');
    }
    return;
  }

  // Default
  showMessage('…');
}

// King dialogue
function talkToKing() {
  if (player.flags.game_clear) {
    showMessage('せかいに へいわが もどった！\nゆうしゃよ、ありがとう！');
    return;
  }
  if (!player.flags.talked_king) {
    player.flags.talked_king = true;
    showMessages([
      'おお ゆうしゃよ！',
      'まおうが きたのしろで\nせかいを くらやみに おとそうとしておる。',
      'まおうを たおし せかいに\nへいわを とりもどしてくれ！',
      'まずは きたのまちで\nそうびを ととのえるのじゃ。',
    ]);
  } else {
    showMessages([
      'おお ゆうしゃよ！\nぶじで なによりじゃ。',
      `Lv:${player.level} HP:${player.hp}/${player.maxHp}を かいふくしよう。`,
    ], () => {
      fullHeal();
      showMessage('HPとMPが かいふくした！');
    });
  }
}

// Princess dialogue
function talkToPrincess() {
  if (!player.flags.maou_defeated) {
    showMessage('ここは まおうのしろ…\nまおうは このさきに いる！');
    return;
  }
  if (!player.flags.game_clear) {
    player.flags.game_clear = true;
    showMessages([
      'おひめさまを たすけだした！',
      'ありがとう ゆうしゃさま！',
      'さあ、しろに もどりましょう！',
    ], () => {
      gameState = 'ending';
      playBGM('ending');
    });
  }
}

// Shop system
let shopState = 'main'; // main, buy_weapon, buy_armor, buy_item
let shopCursor = 0;
let shopSubCursor = 0;

const SHOP_WEAPONS = ['club', 'copper_sword', 'iron_sword', 'steel_sword'];
const SHOP_ARMORS = ['cloth', 'leather', 'chain', 'iron_armor'];
const SHOP_ITEMS_LIST = ['herb', 'wing'];

function openShop() {
  gameState = 'shop';
  shopState = 'main';
  shopCursor = 0;
  playBGM('shop');
}

function updateShop() {
  if (shopState === 'main') {
    const opts = ['ぶきを かう', 'ぼうぐを かう', 'どうぐを かう', 'やめる'];
    const prevSc = shopCursor;
    if (isKeyPressed('ArrowUp') || isKeyPressed('w')) shopCursor = (shopCursor - 1 + opts.length) % opts.length;
    if (isKeyPressed('ArrowDown') || isKeyPressed('s')) shopCursor = (shopCursor + 1) % opts.length;
    if (shopCursor !== prevSc) playSE('cursor');
    if (isConfirmPressed()) {
      playSE('confirm');
      if (shopCursor === 0) { shopState = 'buy_weapon'; shopSubCursor = 0; }
      else if (shopCursor === 1) { shopState = 'buy_armor'; shopSubCursor = 0; }
      else if (shopCursor === 2) { shopState = 'buy_item'; shopSubCursor = 0; }
      else { gameState = 'field'; playBGM('field'); }
    }
    if (isCancelPressed()) { playSE('cancel'); gameState = 'field'; playBGM('field'); }
  } else if (shopState === 'buy_weapon') {
    updateShopBuy(SHOP_WEAPONS, WEAPONS, 'weapon');
  } else if (shopState === 'buy_armor') {
    updateShopBuy(SHOP_ARMORS, ARMORS, 'armor');
  } else if (shopState === 'buy_item') {
    updateShopBuyItem();
  }
}

function updateShopBuy(list, table, type) {
  const prevSs = shopSubCursor;
  if (isKeyPressed('ArrowUp') || isKeyPressed('w')) shopSubCursor = (shopSubCursor - 1 + list.length) % list.length;
  if (isKeyPressed('ArrowDown') || isKeyPressed('s')) shopSubCursor = (shopSubCursor + 1) % list.length;
  if (shopSubCursor !== prevSs) playSE('cursor');
  if (isConfirmPressed()) {
    const id = list[shopSubCursor];
    const item = table[id];
    if (player.gold >= item.price) {
      player.gold -= item.price;
      const flagKey = 'has_' + id;
      if (!player.flags[flagKey]) {
        player.flags[flagKey] = true;
        playSE('buy');
        if (type === 'weapon') equipWeapon(id);
        else equipArmor(id);
        showMessage(`${item.name}を かった！ そうびした！`);
      } else {
        playSE('miss');
        showMessage('もう もっている！');
        player.gold += item.price; // refund
      }
    } else {
      playSE('miss');
      showMessage('おかねが たりない！');
    }
  }
  if (isCancelPressed()) { playSE('cancel'); shopState = 'main'; }
}

function updateShopBuyItem() {
  const prevSi = shopSubCursor;
  if (isKeyPressed('ArrowUp') || isKeyPressed('w')) shopSubCursor = (shopSubCursor - 1 + SHOP_ITEMS_LIST.length) % SHOP_ITEMS_LIST.length;
  if (isKeyPressed('ArrowDown') || isKeyPressed('s')) shopSubCursor = (shopSubCursor + 1) % SHOP_ITEMS_LIST.length;
  if (shopSubCursor !== prevSi) playSE('cursor');
  if (isConfirmPressed()) {
    const id = SHOP_ITEMS_LIST[shopSubCursor];
    const item = ITEMS[id];
    if (player.gold >= item.price) {
      player.gold -= item.price;
      playSE('buy');
      addItem(id, 1);
      showMessage(`${item.name}を かった！`);
    } else {
      playSE('miss');
      showMessage('おかねが たりない！');
    }
  }
  if (isCancelPressed()) { playSE('cancel'); shopState = 'main'; }
}

function renderShop(buf) {
  drawBox(buf, 5, 2, 50, 16, '#fff', '#008');
  drawText(buf, 7, 3, 'ようこそ！ なにを おもとめですか？', '#ff0', '#008');
  drawText(buf, 40, 3, `G:${player.gold}`, '#ff0', '#008');

  if (shopState === 'main') {
    const opts = ['ぶきを かう', 'ぼうぐを かう', 'どうぐを かう', 'やめる'];
    for (let i = 0; i < opts.length; i++) {
      const prefix = i === shopCursor ? '>' : ' ';
      drawText(buf, 7, 5 + i, prefix + opts[i], '#fff', '#008');
    }
  } else if (shopState === 'buy_weapon') {
    renderShopList(buf, SHOP_WEAPONS, WEAPONS, 'ATK');
  } else if (shopState === 'buy_armor') {
    renderShopList(buf, SHOP_ARMORS, ARMORS, 'DEF');
  } else if (shopState === 'buy_item') {
    for (let i = 0; i < SHOP_ITEMS_LIST.length; i++) {
      const id = SHOP_ITEMS_LIST[i];
      const item = ITEMS[id];
      const prefix = i === shopSubCursor ? '>' : ' ';
      const owned = player.items.find(inv => inv.id === id);
      const ownedQty = owned ? owned.qty : 0;
      drawText(buf, 7, 5 + i, `${prefix}${item.name}  ${item.price}G  (所持:${ownedQty})`, '#fff', '#008');
    }
  }
  drawText(buf, 7, 16, '[Enter]購入 [Esc]戻る', '#888', '#008');
}

function renderShopList(buf, list, table, statName) {
  for (let i = 0; i < list.length; i++) {
    const id = list[i];
    const item = table[id];
    const prefix = i === shopSubCursor ? '>' : ' ';
    const stat = statName === 'ATK' ? item.atk : item.def;
    const owned = player.flags['has_' + id] ? '済' : '';
    drawText(buf, 7, 5 + i, `${prefix}${item.name}  ${statName}+${stat}  ${item.price}G ${owned}`, '#fff', '#008');
  }
}

// Boss battle triggers
function startBossBattle(bossId) {
  if (bossId === 'maou') {
    if (player.flags.maou_defeated) {
      showMessage('まおうは もう たおした…');
      return;
    }
    showMessages([
      'まおう「よくぞ ここまで きた ゆうしゃよ…」',
      'まおう「だが ここが きさまの はかばだ！」',
    ], () => {
      startBattle('maou');
    });
  }
}

// Dragon boss in cave
function startDragonBattle() {
  if (player.flags.dragon_defeated) return;
  showMessages([
    'ドラゴンが たちはだかった！',
  ], () => {
    startBattle('dragon');
  });
}
