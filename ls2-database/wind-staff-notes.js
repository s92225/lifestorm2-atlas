'use strict';
(() => {
 // 004a-3.html: paraphrased factual notes, keyed by the source table's equipment ID.
 // Shorthand IDs omit "weapon-staff-"; names shared across translations retain their existing atlas entries.
 const shop=(text,place)=>['購買',text,place];
 const start=text=>['初始裝備',text];
 const chest=['活動寶箱','參加尋寶活動，從舊表所稱的「髒污的箱子」中取得。'];
 const reward=text=>['賞金交換',text];
 const missing=['入手未記載','原表備註空白，未列入手方式。'];
 const from=(id,monster,place)=>['怪物掉落',monster+' · '+place,id,{monster,place}];
 const gear=(text)=>['裝備限制',text];
 const effect=text=>['追加效果',text];
 const resist=text=>['抗性',text];
 const title=text=>['稱號',text];
 const ailment=text=>['附加狀態',text];
 const onlyStaff=gear('只限杖使。');
 window.LS2WindWeaponNotes.staffById={
  c073590589:[[chest]],
  '2a518c173b':[[chest]],
  b1e1f69b22:[[shop('菲爾那村販售。','firna')]],
  '368709f738':[[shop('菲爾那村販售。','firna')]],
  '618966184b':[[shop('賽斯販售。','sais'),from('wind-staff-mummy','木乃伊（マミー）','原表未列地點')],[title('怪我人（原表未列取得條件）。')]],
  c2a194eb38:[[shop('赫普蘭葛村販售。','port'),from('drop-maze-spider','迷宮蜘蛛','原表未列樓層')]],
  '36e728f298':[[shop('地下都市伊庫街販售。')]],
  '0d3ed06f04':[[shop('賽斯販售。','sais')]],
  b65931d80c:[[start('杖使的初始裝備。')]],
  '1acc0ec1cc':[[shop('拉蘭王都販售。','laran')]],
  '28f17a39f9':[[shop('賽斯販售。','sais')]],
  c758121a8a:[[shop('威斯塔村販售。','vester')]],
  abd91a6a90:[[missing]],
  f5cbda9761:[[missing]],
  '0d2f58fad8':[[shop('北滅哈布村販售。')],[title('穿齊黃金套裝可得「成金戰士」。')]],
  cb5ad481c5:[[shop('索利爾市街販售。')],[title('原表列有「手品師」，未寫明取得條件。女性搭配尖帽可得「魔法少女」；男性持有時為「一級危險人物二種限定」，裝備時為「一級危險人物非限定」。')]],
  df747bc9c4:[[shop('魯伊涅村販售。')],[title('穿齊妖精套裝可得「妖精」。')]],
  '8bb74b4b27':[[shop('原表記在シール村販售。')]],
  '33492b8f2c':[[shop('魯伊涅村販售。')],[title('搭配巫師長袍（ソーサラーズローブ），男性可得「ソーサラー」、女性可得「ソーサレス」。')]],
  b011cc8134:[[from('drop-haka-giant','困惑巨人（惑うゴーレム）','艾卡神殿')],[resist('雷抗性提高。')]],
  '8a033fbe61':[[from('drop-dry-bone','乾骨兵','沙漠')],[effect('追加發動火炎。'),resist('火抗性提高。')]],
  afaf2999f9:[[from('wind-staff-gurero-chief','グレロチーフ','希魯溫（シルヴィン）附近')],[effect('追加發動凍刃（凍える刃）。'),resist('冰抗性提高。')]],
  '659f1e6ddf':[[shop('原表記在ノイスン村販售。')],[title('穿齊白銀套裝可得「白銀騎士」。')]],
  d236cafb66:[[reward('以通緝犯ムファー・マライヤ的魂魄換取。')],[onlyStaff,effect('追加發動大火炎。'),resist('火抗性提高，冰抗性降低。')]],
  bf683ebb9c:[[reward('以通緝犯雪之女王貝拉（雪の女王ベラ）的魂魄換取。')],[onlyStaff,effect('追加發動凍刃（凍てつく刃）。'),resist('冰抗性提高，火抗性降低。')]],
  '8d18375fa6':[[from('drop-ruin-satan','撒旦','古代遺跡最下層'),reward('原表列出ジョパン・ヘルケス與ショパン・ヘラケレス的魂魄交換記錄；兩個名稱是否指同一對象，未確認。')],[resist('全抗性提高。'),title('搭配天使帽及翼靴（ウィングブーツ），可得「智天使的使者」（智天の使い）。')]],
  db67788521:[[from('wind-staff-ice-demon','冰靈魔人（氷霊魔人）','冰之寨 5 樓')]],
  '4abc335b3d':[[from('wind-staff-girero','ギレロ','法爾拉修洞窟')],[onlyStaff,resist('全抗性提高。'),title('穿齊水晶套裝可得「水晶騎士」（クリスタルナイト）。')]],
  '3f23e93dac':[[from('wind-staff-casualties','カジュアルティーズ','葛樊山脈')],[onlyStaff]],
  '3cb2cef5fd':[[['入手未確認','原表明記詳情不明，未列入手方式或效果。']]],
  '90838d84d9':[[from('wind-staff-grateful-dead','グレイトフル・デッド','葛樊山脈的小屋')],[onlyStaff]],
  '86a5690872':[[from('wind-staff-tail-absinder','テールアブシンダー','欺瞞神殿')],[ailment('沉默。')]],
  d34a60bebd:[[from('wind-staff-nuclear-slime','ニュークリアスライム','黑之神殿')],[onlyStaff,effect('回復 20–30 HP。'),title('原表列有「星杖尊師」，未寫明取得條件。')]],
  '518d85e6aa':[[from('wind-staff-golden-trooper','金色巨人兵','黑之神殿')],[onlyStaff,effect('解除中毒及石化。')]],
  b04afe656b:[[from('wind-staff-undersea-cyclops','アンダーシークロプス','海底洞窟')]],
  '4d968b6a64':[[from('wind-staff-pg002bl','PG-002-BL','欺瞞神殿')],[onlyStaff,ailment('石化。')]],
  '979439cdeb':[[chest],[onlyStaff,title('原表列有「符文大師」（ルーンマスター），未寫明取得條件。')]]
 };
})();
