/* Gym Quest 3D: chat filter. Every message is checked twice: when it is typed (so the sender sees what happened)
   and again when it arrives (so a changed copy of the page cannot get past it).
   - Swear words, sexual words, slurs and insults are masked with ★.
   - Political talk, links, app names, e-mail addresses, phone numbers and other personal details are blocked
     outright, because masking one word does not remove the meaning.
   It looks through tricks such as f.u.c.k, f u c k, fuuuck, sh1t and $h!t.
   Words in WHOLE / POLITICAL_WHOLE only count as a whole word, because they hide inside ordinary words
   (class, scrap, closer, computing, crisis, administer). A teacher can add words to the lists. */

const MASK = ['fuck', 'fuk', 'fck', 'fuc', 'shit', 'sht', 'bitch', 'btch', 'cunt', 'dick', 'cock', 'pussy', 'puss', 'penis', 'vagina', 'boob', 'tits', 'titty',
  'bastard', 'ass', 'asshole', 'arse', 'wank', 'whore', 'slut', 'porn', 'sex', 'sexy', 'nude', 'naked', 'horny', 'rape', 'rapist', 'cum', 'jizz', 'dildo', 'milf', 'hentai',
  'nigger', 'nigga', 'faggot', 'fag', 'retard', 'tranny', 'chink', 'paki', 'keling', 'spastic',
  'stupid', 'idiot', 'dumb', 'moron', 'loser', 'ugly', 'fatso', 'killyourself', 'kys', 'stfu', 'wtf', 'omfg', 'bullshit', 'damn', 'crap',
  // Singlish, Malay, Hokkien and Cantonese vulgarities
  'knn', 'kns', 'cb', 'ccb', 'cheebai', 'chibai', 'jibai', 'nabei', 'lanjiao', 'lanjio', 'kanina', 'kaninabu', 'pukimak', 'puki', 'pundek', 'babi', 'sial', 'celaka',
  'bodoh', 'lj', 'kimak', 'puta', 'pantat', 'sohai', 'diulei', 'tiko',
  // Chinese
  '操', '肏', '他妈', '妈的', '傻逼', '煞笔', '屌', '鸡巴', '婊', '滚蛋', '去死', '白痴', '笨蛋'];
const WHOLE = new Set(['ass', 'arse', 'sex', 'cum', 'fag', 'cb', 'lj', 'knn', 'kns', 'ccb', 'puta', 'dumb', 'ugly', 'crap', 'damn', 'tits', 'boob', 'puss', 'dick', 'cock',
  'babi', 'sial', 'paki', 'sht', 'fuc', 'fuk', 'tiko', 'nude', 'kys', 'rape', 'rapist', 'loser', 'moron', 'wank', 'horny', 'sohai', 'puki', 'wtf']);

const POLITICAL = ['politic', 'election', 'elections', 'vote', 'voting', 'ballot', 'parliament', 'minister', 'primeminister', 'president', 'government', 'govt', 'gahmen', 'opposition',
  'pap', 'workersparty', 'psp', 'sdp', 'leehsienloong', 'leekuanyew', 'lawrencewong', 'pritamsingh', 'tharman', 'cheesoonjuan',
  'trump', 'biden', 'kamalaharris', 'obama', 'putin', 'xijinping', 'zelensky', 'netanyahu', 'kimjongun', 'narendramodi', 'anwaribrahim',
  'democrat', 'republican', 'communist', 'communism', 'socialist', 'fascist', 'nazi', 'hitler', 'dictator', 'regime',
  'protest', 'riot', 'propaganda', 'terrorist', 'terrorism', 'hamas', 'israel', 'palestine', 'gaza', 'ukraine', 'russia', 'taiwanindependence',
  'tiananmen', 'jihad', 'isis', 'immigrant', 'foreigntalent', 'racist', 'racism', 'religion', 'atheist',
  '共产党', '习近平', '政府', '选举', '台独', '政治', '人民行动党', '工人党'];
const POLITICAL_WHOLE = new Set(['pap', 'psp', 'sdp', 'vote', 'riot', 'isis', 'nazi', 'minister', 'election', 'elections', 'trump', 'putin', 'govt', 'regime']);

const LEET = {'0': 'o', '1': 'i', '!': 'i', '|': 'i', '3': 'e', '4': 'a', '@': 'a', '5': 's', '$': 's', '7': 't', '+': 't', '8': 'b', '9': 'g', '(': 'c', '<': 'c'};
const squash = s => s.replace(/(.)\1+/g, '$1');   // fuuuuck -> fuck
const norm = w => w.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[0-9!|@$+(<]/g, c => LEET[c] || c).replace(/[^a-z\u4e00-\u9fff]/g, '');
const rules = (list, whole) => list.map(b => ({b, bs: squash(b), whole: whole.has(b)}));
const MASK_R = rules(MASK, WHOLE), POL_R = rules(POLITICAL, POLITICAL_WHOLE);

/* one normalised word against a list: whole words must match exactly (so Bob is not boob); others may sit inside the word */
function hits(word, list) {
  const ws = squash(word);
  for (const r of list) if (r.whole ? word === r.b : (word.includes(r.b) || (r.bs.length >= 4 && ws.includes(r.bs)))) return true;
  return false;
}
/* letters joined across the whole message (spaced-out words); only longer non-whole words, to avoid joins like "is is" */
const inJoined = (joined, list) => { const js = squash(joined); return list.some(r => !r.whole && r.b.length >= 4 && (joined.includes(r.b) || js.includes(r.bs))); };

/* returns {text, masked, blocked, reason} */
export function filterChat(raw) {
  const text = String(raw || '').replace(/[\u0000-\u001f\u200b-\u200f\u2028-\u202e\ufeff]/g, '').replace(/\s+/g, ' ').trim().slice(0, 120);
  if (!text) return {text: '', blocked: true, reason: 'empty'};
  if (/(https?:|www\.|\.(com|sg|net|org|io|gg|ly)\b|discord|instagram|\binsta\b|tiktok|snapchat|whatsapp|telegram|t\.me|youtube|roblox\.com)/i.test(text)) return {text, blocked: true, reason: 'link'};
  if (/[^\s@]+@[^\s@]+\.[a-z]{2,}/i.test(text)) return {text, blocked: true, reason: 'personal'};
  if (/(\d[\s\-.]?){8,}/.test(text)) return {text, blocked: true, reason: 'personal'};
  if (/\b(my|your|ur)\s+(address|number|phone|hp|handphone|password|pw|ic|nric|house|block|blk)\b/i.test(text)) return {text, blocked: true, reason: 'personal'};
  const tokens = text.split(/\s+/), words = tokens.map(norm), joined = words.join('');
  if (words.some(w => w && hits(w, POL_R)) || inJoined(joined, POL_R)) return {text, blocked: true, reason: 'political'};
  let masked = false;
  const out = tokens.map((p, i) => { if (words[i] && hits(words[i], MASK_R)) { masked = true; return '★'.repeat(Math.min(6, Math.max(3, p.length))); } return p; });
  // single letters with spaces or dots between them: "f u c k", "s h i t"
  for (let i = 0; i < tokens.length; i++) {
    let j = i, run = '';
    while (j < tokens.length && words[j].length === 1) { run += words[j]; j++; }
    if (j - i >= 3 && inJoined(run, MASK_R)) { for (let k = i; k < j; k++) out[k] = '★'; masked = true; }
    if (j > i) i = j - 1;
  }
  // a rude word split some other way that the word-by-word pass missed
  if (!masked && inJoined(joined, MASK_R)) return {text: '★★★★', masked: true};
  return {text: out.join(' '), masked};
}
export const REASONS = {
  political: 'Let\u2019s keep politics and religion out of Gym Quest. Message not sent.',
  link: 'Links and app names can\u2019t be shared in chat. Message not sent.',
  personal: 'Keep personal details (numbers, addresses, e-mails) private. Message not sent.',
  empty: ''
};
