/*
 * 舍房派系事件：全部虛構，新增衝突與站邊後的日常選擇。
 * 事件沿用 data/factions.js 的派系代號與 {facA}、{facB} 文字替換規則。
 */
(function (G) {
  var D = (G.GAME_DATA = G.GAME_DATA || {});
  var E = (D.events = D.events || []);

  // ── 衝突事件 ──
  E.push({
    id: 'fac_read_time', feud: 'main', who: 'lao', system: true,
    title: '放封時間表',
    text: '教授想把放封前的空檔留給讀書會，大隻說運動時間被切得像剩菜。老董把筆遞給你，說：「冠軍來排，出了事算你有管理經驗。」',
    choices: [
      { text: '「先讀書，腦袋也要放封。」（站{facA}）', side: 'a', fx: { edu: 1, mood: -2 }, result: '教授替你留了前排座位，還附贈一份閱讀心得格式。大隻開始在旁邊默數深蹲，像在替書本倒數。' },
      { text: '「先運動，身體不能只靠意志力。」（站{facB}）', side: 'b', fx: { stamina: 2, mood: 2 }, result: '大隻帶大家把運動時間排回去，小凱立刻問能不能加一場電競體能訓練。教授在表格上寫下「因果關係薄弱」。' },
      { text: '排成兩段輪流（嘴砲對決）', duel: { opp: 'mediate', special: 'feud', win: { fx: { social: 2, mood: 3 }, result: '你把時段切成兩段，還替交接留了五分鐘。教授說安排合理，大隻說五分鐘剛好夠熱身，兩邊都把你的表格收走了。' }, lose: { fx: { mood: -4 }, result: '你才講到「時間管理」，兩邊就開始管理你的發言時間。最後大家各自散開，表格成了唯一沒被採納的東西。' } } },
      { text: '「我去排隊，別把我排進表格。」', side: 'none', fx: { stamina: 1 }, result: '你假裝在研究地板紋路，兩邊都認為你在沉思。放封結束後，教授問你沉思的結論；你說地板需要重漆。' }
    ]
  });
  E.push({
    id: 'fac_vegetable_review', feud: 'main', who: 'bo', system: true,
    title: '阿伯的菜評',
    text: '阿伯端出自製的菜，教授試了一口，精準地說：「口感有待修正。」阿伯笑容沒變，整個舍房卻像突然開始期末考。',
    choices: [
      { text: '替教授補充評語（站{facA}）', side: 'a', fx: { edu: 1, mood: -2 }, result: '你說這道菜的風味需要更多研究。教授點頭，阿伯把你的份量盛得很有研究性：少得值得寫論文。' },
      { text: '替阿伯說話（站{facB}）', side: 'b', fx: { social: 2, mood: 3 }, result: '你說這是家常味，阿伯拍了拍你的肩，替你加了一筷子。教授把「家常」兩字記下來，像是準備列入考題。' },
      { text: '請兩人盲評自己做的白飯（嘴砲對決）', duel: { opp: 'mediate', special: 'feud', win: { fx: { social: 2, mood: 3 }, result: '你端出三碗白飯，說是三種流派，兩人都認真評了半天。最後一致同意你煮得普通，舍房難得有了共同研究成果。' }, lose: { fx: { mood: -3 }, result: '教授指出盲評樣本不足，阿伯指出你連飯都沒煮熟。你成功讓兩個人暫時不評論彼此，改評論你。' } } },
      { text: '低頭吃自己的份', side: 'none', fx: { stamina: 1 }, result: '你專心吃飯，彷彿桌上沒有評審團。阿伯說你有眼光，教授說你沒有提出任何可驗證的主張。' }
    ]
  });
  E.push({
    id: 'fac_kai_boss', feud: 'main', who: 'kai', system: true,
    title: '小凱拜師',
    text: '小凱拿著摺好的紙，問你該拜老董還是大隻當老大。老董說先學規矩，大隻只說「核心要出力」，小凱已經開始做筆記。',
    choices: [
      { text: '「老董教你看懂規矩。」（站{facA}）', side: 'a', fx: { edu: 1, social: 1 }, result: '老董教小凱怎麼把床鋪整理到看起來像沒住過人。小凱說這比排位賽還難，老董說至少這裡沒有隊友掛機。' },
      { text: '「跟大隻練，先把基本功顧好。」（站{facB}）', side: 'b', fx: { stamina: 2, mood: 2 }, result: '大隻帶小凱做了一套簡單伸展，小凱問這算不算新手教學。大隻沉默點頭，像是剛完成一堂完整講座。' },
      { text: '讓小凱自己排一週課表（嘴砲對決）', duel: { opp: 'mediate', special: 'feud', win: { fx: { social: 2, edu: 1 }, result: '你讓小凱把讀書、整理和運動排進課表，兩位前輩輪流簽名認證。小凱說終於有攻略了，老董說那叫日常。' }, lose: { fx: { mood: -4 }, result: '小凱的課表被兩邊各改一半，最後連休息都排了兩個時段。你輸了，小凱卻決定先去睡覺。' } } },
      { text: '「先拜鬧鐘，起得來再說。」', side: 'none', fx: { mood: 2, mouth: 1 }, result: '小凱把鬧鐘寫進紙上，兩邊都覺得你有道理。隔天他沒起來，大家又覺得鬧鐘比較有責任。' }
    ]
  });
  E.push({
    id: 'fac_clean_roster', feud: 'main', who: 'lao', system: true,
    title: '打掃輪值表',
    text: '老董拿出新的打掃輪值表，教授說排得很公平，大隻發現運動場派連續三天都要擦地。表格看起來很整齊，怨氣也排得很整齊。',
    choices: [
      { text: '支持老董照表操課（站{facA}）', side: 'a', fx: { edu: 1, mood: -2 }, result: '教授指出表格沒有計算錯誤，老董說規矩就是規矩。大隻拿起抹布，擦得像在替地板做體能測驗。' },
      { text: '支持大隻重新輪班（站{facB}）', side: 'b', fx: { social: 2, mood: 2 }, result: '大隻把連續三天改成輪流，阿伯還補上一條「煮飯的人少擦一格」。老董看完說可以，然後問誰要負責更新表格。' },
      { text: '抽籤決定誰重排（嘴砲對決）', duel: { opp: 'mediate', special: 'feud', win: { fx: { social: 2, mood: 3 }, result: '你用紙籤重排，兩派各抽到幾天，連老董都承認看起來公平。大家盯著你，像是在等你下次也負責抽籤。' }, lose: { fx: { mood: -3 }, result: '你抽到的紙籤剛好全是空白，兩邊都說這證明抽籤不可靠。輪值表留著，你多了一項解釋工作的輪值。' } } },
      { text: '默默把自己的名字寫上去', side: 'none', fx: { stamina: -2, mood: 2 }, result: '你多接了一天，兩邊都安靜了一下。老董說你有責任感，大隻說下次不要自己加班。' }
    ]
  });
  E.push({
    id: 'fac_roach_rumor', feud: 'main', who: 'roach', system: true,
    title: '蟑螂的兩份消息',
    text: '蟑螂分別告訴兩邊，對方下週要改掉大家最在意的時段。兩邊都來問你消息哪裡來，蟑螂在旁邊忙著整理一疊沒人看過的紙。',
    choices: [
      { text: '替房長派查證（站{facA}）', side: 'a', fx: { social: 1, risk: 2 }, result: '你跟老董、教授逐條問清楚，才發現消息的標點都不一樣。蟑螂說那叫客製化服務，老董說那叫下次先問本人。' },
      { text: '替運動場派查證（站{facB}）', side: 'b', fx: { mouth: 1, social: 1, risk: 2 }, result: '大隻和阿伯直接去問，消息當場縮成「可能有人提過」。蟑螂笑說傳聞會長大，你說它長得比你直播觀眾還快。' },
      { text: '把兩份消息放一起核對（嘴砲對決）', duel: { opp: 'mediate', special: 'feud', win: { fx: { social: 2, mood: 3 }, result: '你把兩邊的說法放在一起，連語氣都對出來了。蟑螂承認是他轉述的，還補一句：「至少你們現在有共同話題。」' }, lose: { fx: { mood: -4 }, result: '你還沒核對完，兩派已經互問誰先說的。蟑螂把紙收回去，說這次是免費示範，沒人覺得划算。' } } },
      { text: '「我沒聽到，可能是回音。」', side: 'none', fx: { mood: 2 }, result: '你把自己說成走廊回音，兩邊都不太相信。蟑螂說中立的人最適合當傳聲筒，你立刻決定少開口。' }
    ]
  });
  E.push({
    id: 'fac_farm_tools', feud: 'farm', who: 'tu', system: true,
    title: '工具架位置',
    text: '土豆想把常用工具放在菜園入口，阿哲想照使用頻率排成一列。兩人都畫了圖，主管只說工具要歸位，沒有指定誰的圖比較像圖。',
    choices: [
      { text: '照土豆的經驗放（站{facA}）', side: 'a', fx: { stamina: 1, mood: 2 }, result: '土豆把常用工具排在順手的位置，還講了每件工具的菜園履歷。阿哲記下取用時間，說數據至少證明土豆真的常用。' },
      { text: '照阿哲的表格放（站{facB}）', side: 'b', fx: { edu: 1, mood: -2 }, result: '阿哲貼好分類標籤，工具架看起來像準備接受稽核。土豆找工具快了一點，接著花時間研究標籤是不是也要澆水。' },
      { text: '試一週再決定（嘴砲對決）', duel: { opp: 'mediate', special: 'feud', win: { fx: { edu: 2, social: 1 }, result: '你提議一週後比較取用是否順手，土豆負責實作、阿哲負責記錄。兩個人都接受了，工具架首次有了正式的觀察期。' }, lose: { fx: { mood: -3 }, result: '你提議試行，土豆問要不要先試種一週，阿哲問樣本怎麼定義。主管把工具放回去，說先照原位就好。' } } },
      { text: '幫忙把工具放回原位', side: 'none', fx: { stamina: -2, social: 1 }, result: '你照著原本的位置一件件放好，兩人都暫時沒話說。阿哲說這是基準線，土豆說這叫本來就該這樣。' }
    ]
  });

  // ── 一般派系事件 ──
  E.push({
    id: 'fac_a_bookmark', who: 'prof', prisons: ['main'], chapter: [2, 3], repeat: true, cooldown: 7, req: { facSide: 'a' },
    title: '讀書會點名', text: '教授把讀書會名單交給你，說每個人都要講一句心得。老董提醒你，心得可以短，態度不能短。',
    choices: [
      { text: '認真寫一段心得', fx: { edu: 2, mood: -2, aff: { prof: 5 } }, result: '教授替你的段落圈了幾個字，最後寫「有進步」。老董看完說至少比開會紀錄短。' },
      { text: '用遊戲戰術分析書中人物', fx: { mouth: 1, fans: 1, aff: { prof: 3 } }, result: '你把人物選擇講成一場逆風局，教授說比喻不精確，但勉強有結構。讀書會第一次有人問你下一章的攻略。' }
    ]
  });
  E.push({
    id: 'fac_a_house_rules', who: 'lao', prisons: ['main'], chapter: [2, 3], repeat: true, cooldown: 8, req: { facSide: 'a' },
    title: '房長的提醒紙', text: '老董請你把舍房注意事項抄成一張提醒紙，教授說格式要一致。抄到第三條，你發現規矩比遊戲更新公告還勤。',
    choices: [
      { text: '仔細整理成條列', fx: { edu: 1, social: 2, aff: { lao: 5 } }, result: '老董把提醒紙貼好，教授稱讚標點統一。你獲得兩位長輩的認可，以及一支快沒水的筆。' },
      { text: '加上簡短的「新手須知」', fx: { mouth: 1, fans: 1, aff: { lao: 3 } }, result: '你把規矩改寫得像新手教學，老董說清楚就好，教授說「新手」一詞不夠正式。大家還是看完了。' }
    ]
  });
  E.push({
    id: 'fac_b_stretch_queue', who: 'big', prisons: ['main'], chapter: [2, 3], repeat: true, cooldown: 6, req: { facSide: 'b' },
    title: '運動前伸展', text: '大隻帶大家做簡單伸展，小凱問能不能加一套手腕暖身。阿伯說先別急，連摺菜單都要先暖手。',
    choices: [
      { text: '跟著大隻做完', fx: { stamina: 3, mood: 2, aff: { big: 5 } }, result: '你把動作做完整，大隻點頭說核心有醒。小凱追問核心會不會排位，沒人回答他。' },
      { text: '教小凱做手腕暖身', fx: { social: 2, mood: 3, aff: { kai: 5 } }, result: '你示範幾個輕鬆的活動方式，小凱立刻說這是職業選手的秘密。大隻補充：「也是一般人手腕的秘密。」' }
    ]
  });
  E.push({
    id: 'fac_b_menu_vote', who: 'bo', prisons: ['main'], chapter: [2, 3], repeat: true, cooldown: 7, req: { facSide: 'b' },
    title: '阿伯的菜單投票', text: '阿伯想替晚餐配菜做投票，小凱提議用手勢，大隻說舉手比較省事。投票規則討論得比菜單還久。',
    choices: [
      { text: '幫忙統計票數', fx: { social: 2, edu: 1, aff: { bo: 5 } }, result: '你把票數記得清清楚楚，阿伯說你適合當副總舖師。教授路過看了一眼，說統計方式尚可。' },
      { text: '提議每週輪流選', fx: { mood: 4, social: 1, aff: { bo: 3 } }, result: '阿伯接受輪流選，小凱把下週先選的權利當成冠軍獎盃。大隻說只要不要把伸展排進菜單就好。' }
    ]
  });
  E.push({
    id: 'fac_none_recruit', who: 'roach', prisons: ['main'], chapter: [2, 3], repeat: true, cooldown: 6, req: { facSide: 'none' },
    title: '兩邊都來問', text: '老董邀你旁聽讀書會，大隻邀你去運動場，兩邊都說只是順路問問。蟑螂看著你，像在等中立立場的報價。',
    choices: [
      { text: '兩邊都去一小段', fx: { stamina: -1, social: 3, aff: { lao: 3, big: 3 } }, result: '你先聽一段心得，再跟著伸展幾下。兩邊都說你很會安排，蟑螂說這叫分散風險。' },
      { text: '請兩邊把邀請寫下來', fx: { edu: 1, mouth: 1, aff: { roach: 5 } }, result: '你拿到兩張內容不同的紙，格式卻都像臨時寫的。蟑螂說中立最好賺，因為不用先買隊服。' }
    ]
  });
  E.push({
    id: 'fac_none_roach_margin', who: 'roach', prisons: ['main'], chapter: [2, 3], repeat: true, cooldown: 8, req: { facSide: 'none' },
    title: '中立行情', text: '蟑螂說中立最好賺，兩邊有什麼消息都會先來找你。你問他賺在哪裡，他說「先記帳，細節之後談」。',
    choices: [
      { text: '請他把帳目講清楚', fx: { edu: 1, money: 2, aff: { roach: 3 } }, result: '蟑螂拿出一張只有總額的紙，說這叫精簡報表。你拿到一點零用，還是沒弄懂收入欄是哪一欄。' },
      { text: '把兩邊的消息都核對後再說', fx: { social: 2, mood: 3, aff: { roach: 5 } }, result: '你逐一確認內容，最後只留下真的消息。蟑螂說你把簡單事情弄複雜了，兩邊卻都開始信你傳的話。' }
    ]
  });
})(typeof window !== 'undefined' ? window : globalThis);
