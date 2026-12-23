{const row=(k,r)=>[...k].map((c,i)=>[c,r.split(" ")[i]]);
const H=[["あいうえお","a i u e o"],["かきくけこ","ka ki ku ke ko"],["さしすせそ","sa shi su se so"],["たちつてと","ta chi tsu te to"],["なにぬねの","na ni nu ne no"],["はひふへほ","ha hi fu he ho"],["まみむめも","ma mi mu me mo"],["やゆよ","ya yu yo"],["らりるれろ","ra ri ru re ro"],["わをん","wa o n"]].flatMap(x=>row(...x));
const K=c=>String.fromCharCode(c.charCodeAt(0)+96);
LM.langs.ja={name:"日語",self:"日本語",hi:"こんにちは",tag:"ja",color:"#c02660",nospace:1,where:"日本",speakers:"漢字能幫你猜意思，但唸法不同",
intro:"平假名、片假名和漢字混用，動詞放句尾。這裡教的是對陌生人也適用的禮貌體。",
items:`こんにちは|konnichiwa|字尾的 は 唸 wa
おはようございます|ohayō gozaimasu
おやすみなさい|oyasuminasai
さようなら|sayōnara|同事朋友間多說 じゃあ、また
お元気ですか|ogenki desu ka
元気です|genki desu
お名前は何ですか|onamae wa nan desu ka
私の名前はメイです|watashi no namae wa Mei desu
はじめまして|hajimemashite|初次見面專用
台湾から来ました|Taiwan kara kimashita
ありがとうございます|arigatō gozaimasu
どういたしまして|dō itashimashite
すみません|sumimasen|也用來叫店員
大丈夫です|daijōbu desu
はい|hai
いいえ|iie
少々お待ちください|shōshō omachi kudasai
わかりません|wakarimasen
もう一度言ってください|mō ichido itte kudasai
英語を話せますか|eigo o hanasemasu ka
一|ichi
二|ni
三|san
四|yon|也唸 shi
五|go
六|roku
七|nana|也唸 shichi
八|hachi
九|kyū|也唸 ku
十|jū
今日|kyō
明日|ashita
昨日|kinō
今|ima
朝|asa
夜|yoru
月曜日|getsuyōbi
日曜日|nichiyōbi
今、何時ですか|ima, nanji desu ka
いつですか|itsu desu ka
私|watashi
あなた|anata|平常用「姓＋さん」稱呼對方
お父さん|otōsan|對外人提自己爸爸說 父
お母さん|okāsan|對外人提自己媽媽說 母
お兄さん|onīsan
妹|imōto
友達|tomodachi
先生|sensei
子供|kodomo
家族|kazoku
水|mizu
ご飯|gohan
麺|men
鶏肉|toriniku
魚|sakana
卵|tamago
果物|kudamono
コーヒー|kōhī
お茶|ocha
砂糖|satō
お腹が空きました|onaka ga sukimashita
メニューをください|menyū o kudasai
これにします|kore ni shimasu
辛くしないでください|karaku shinaide kudasai
おいしいです|oishii desu
ベジタリアンです|bejitarian desu
お水をください|omizu o kudasai
これは何ですか|kore wa nan desu ka
持ち帰りできますか|mochikaeri dekimasu ka
お会計お願いします|okaikei onegai shimasu
空港|kūkō
駅|eki
ホテル|hoteru
左|hidari
右|migi
まっすぐ|massugu
トイレはどこですか|toire wa doko desu ka
空港に行きたいです|kūkō ni ikitai desu
ここで止めてください|koko de tomete kudasai
遠いですか|tōi desu ka
市場|ichiba
お金|okane
百|hyaku
いくらですか|ikura desu ka
高すぎます|takasugimasu
少し安くなりますか|sukoshi yasuku narimasu ka|一般商店不太講價
見ているだけです|mite iru dake desu
これを買います|kore o kaimasu
カードで払えますか|kādo de haraemasu ka
もっと大きいのはありますか|motto ōkii no wa arimasu ka
大きい|ōkii
小さい|chiisai
暑い|atsui|天氣熱；東西燙寫 熱い，同音
寒い|samui|天氣冷；東西冰說 冷たい
新しい|atarashii
高い|takai|也有「高」的意思
安い|yasui
きれい|kirei
速い|hayai
遅い|osoi
食べる|taberu
飲む|nomu
行く|iku
来る|kuru
見る|miru
聞く|kiku
話す|hanasu
買う|kau
寝る|neru
勉強する|benkyō suru
助けて！|tasukete
道に迷いました|michi ni mayoimashita
気分が悪いです|kibun ga warui desu
医者を呼んでください|isha o yonde kudasai
病院|byōin
警察|keisatsu
薬局|yakkyoku
パスポートをなくしました|pasupōto o nakushimashita
ここが痛いです|koko ga itai desu
ピーナッツアレルギーです|pīnattsu arerugī desu`,
lettersTitle:"五十音",lettersNote:"左邊平假名、右邊片假名。片假名多用來寫外來語。",letters:H.map(([c,r])=>`${c} ${K(c)}|${r}|${c}|`).join("\n"),
grammar:`は 標出主題|A は B です＝A 是 B。|これは水です|kore wa mizu desu|這是水
動詞放句尾|受詞後面加 を，再接動詞。|水を飲みます|mizu o nomimasu|喝水
か 變問句|句尾加 か，語序不用改。|これはお茶ですか|kore wa ocha desu ka|這是茶嗎？
ます 改否定|ます 換成 ません 就是「不」。|食べません|tabemasen|不吃`,
dialog:{title:"在拉麵店點餐",lines:`A|いらっしゃいませ。/ご注文は/お決まりですか。|irasshaimase. gochūmon wa okimari desu ka|歡迎光臨，決定好要點什麼了嗎？
B|味噌ラーメンを/一つ/ください。|miso rāmen o hitotsu kudasai|請給我一碗味噌拉麵。
A|お飲み物は/いかがですか。|onomimono wa ikaga desu ka|需要飲料嗎？
B|お水で/大丈夫です。|omizu de daijōbu desu|水就好。
A|かしこまりました。/少々/お待ちください。|kashikomarimashita. shōshō omachi kudasai|好的，請稍等。
B|はい、/ありがとう/ございます。|hai, arigatō gozaimasu|好，謝謝。`}};}
