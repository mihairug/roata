// Ce are de spus fiecare zi: starea lunii și un citat din canonul pāli. Totul se calculează pe telefon.

/* ---------- luna: momentele exacte ale fazelor (Meeus, Astronomical Algorithms, cap. 49) ---------- */
const R = Math.PI / 180, cache = {};
// n = numărul fazei: n%4 → 0 lună nouă, 1 primul pătrar, 2 lună plină, 3 ultimul pătrar
export function phaseTime(n) {
  if (cache[n]) return cache[n];
  const k = n / 4, q = ((n % 4) + 4) % 4, T = k / 1236.85, E = 1 - .002516 * T - .0000074 * T * T, s = x => Math.sin(x * R), c = x => Math.cos(x * R);
  const M = 2.5534 + 29.1053567 * k, L = 201.5643 + 385.81693528 * k + .0107582 * T * T, F = 160.7108 + 390.67050284 * k - .0016118 * T * T, O = 124.7746 - 1.56375588 * k;
  let d = 2451550.09766 + 29.530588861 * k + .00015437 * T * T - .00017 * s(O);
  if (q % 2) {
    d += -.62801 * s(L) + .17172 * E * s(M) - .01183 * E * s(L + M) + .00862 * s(2 * L) + .00804 * s(2 * F) + .00454 * E * s(L - M) + .00204 * E * E * s(2 * M) - .0018 * s(L - 2 * F) - .0007 * s(L + 2 * F)
      - .0004 * s(3 * L) - .00034 * E * s(2 * L - M) + .00032 * E * s(M + 2 * F) + .00032 * E * s(M - 2 * F) - .00028 * E * E * s(L + 2 * M) + .00027 * E * s(2 * L + M);
    const w = .00306 - .00038 * E * c(M) + .00026 * c(L) - .00002 * c(L - M) + .00002 * c(L + M) + .00002 * c(2 * F); d += q === 1 ? w : -w;
  } else {
    const a = q ? [-.40614, .17302, .01614, .01043, .00734, -.00515, .00209] : [-.4072, .17241, .01608, .01039, .00739, -.00514, .00208];
    d += a[0] * s(L) + a[1] * E * s(M) + a[2] * s(2 * L) + a[3] * s(2 * F) + a[4] * E * s(L - M) + a[5] * E * s(L + M) + a[6] * E * E * s(2 * M) - .00111 * s(L - 2 * F) - .00057 * s(L + 2 * F)
      + .00056 * E * s(2 * L + M) - .00042 * s(3 * L) + .00042 * E * s(M + 2 * F) + .00038 * E * s(M - 2 * F) - .00024 * E * s(2 * L - M);
  }
  return cache[n] = (d - 2440587.5) * 864e5 - 72e3; // JDE → ms Unix, minus ΔT
}
const last = t => { let n = Math.floor((t / 864e5 + 2440587.5 - 2451550.1) / 29.530588861 * 4) + 2; while (phaseTime(n) > t) n--; return n; };
// 0 = lună nouă, 0.5 = lună plină
export const phase = t => { const n = last(+t), a = phaseTime(n), b = phaseTime(n + 1); return ((((n % 4) + 4) % 4) + (t - a) / (b - a)) / 4 % 1; };

const Q = ['Lună nouă', 'Primul pătrar', 'Lună plină', 'Ultimul pătrar'];
const SEEN = [
  ['Seceră în creștere', 'Se vede spre apus, curând după asfințit.'],
  ['Lună în creștere', 'E sus pe cer seara și apune după miezul nopții.'],
  ['Lună în descreștere', 'Răsare după lăsarea serii și se mai vede dimineața, spre apus.'],
  ['Seceră în descreștere', 'Se vede spre răsărit, înainte de zori.'],
];
const AT = ['Luna nu se vede: răsare și apune odată cu soarele.', 'Jumătate luminată, sus pe cer la asfințit.', 'Răsare la asfințit și luminează toată noaptea.', 'Jumătate luminată, răsare pe la miezul nopții.'];
// Doar tradiții pentru care am găsit o sursă; în celelalte luni rămâne textul general.
const FULL = {
  0: 'În Sri Lanka, luna plină din ianuarie amintește de prima vizită a lui Buddha pe insulă, potrivit tradiției.',
  1: 'În preajma ei se ține de obicei Māgha Pūjā, amintirea adunării celor 1250 de discipoli în jurul lui Buddha.',
  4: 'În preajma ei se ține de obicei Vesak: nașterea, trezirea și stingerea lui Buddha.',
  5: 'În Sri Lanka e Poson, amintirea sosirii învățăturii pe insulă.',
  6: 'În preajma ei se ține de obicei Āsāḷha Pūjā, amintirea primei învățături: punerea în mișcare a Roții Dharmei.',
  9: 'În preajma ei se încheie de obicei retragerea din sezonul ploilor, când călugării își cer unii altora îndrumare.',
  10: 'Amintește de luna plină Komudī, când Buddha a vorbit despre atenția la respirație (Majjhima Nikāya 118).',
};
export function moonDay(date) {
  const y = date.getFullYear(), m = date.getMonth(), d = date.getDate(), a = +new Date(y, m, d), b = +new Date(y, m, d + 1), f = phase(+new Date(y, m, d, 12)), n = last(b - 1);
  if (phaseTime(n) >= a) {
    const q = ((n % 4) + 4) % 4;
    return { f: q / 4, n, name: Q[q], text: [AT[q], q === 2 && FULL[m] || '', 'Zi de uposatha, ținută tradițional pentru practică mai intensă.'].filter(Boolean).join(' ') };
  }
  const nx = new Date(phaseTime(n + 1)), days = Math.round((new Date(nx.getFullYear(), nx.getMonth(), nx.getDate()) - a) / 864e5), [name, seen] = SEEN[Math.floor(f * 4)];
  return { f, n: null, name, text: `${seen} Luminată cam ${Math.round((1 - Math.cos(2 * Math.PI * f)) * 50)}%. ${Q[(((n + 1) % 4) + 4) % 4]} ${days === 1 ? 'mâine' : `peste ${days} zile`}.` };
}

/* ---------- citate ---------- */
// Traduse în română după ediția engleză a lui Bhikkhu Sujato (SuttaCentral, domeniu public, CC0).
// Cheia este adresa textului pe suttacentral.net. Nu schimba cheile: jurnalul le ține minte.
const MOON = {
  dhp172: 'Cel care a fost cândva nepăsător, dar s-a întors spre luare-aminte, luminează lumea ca luna ieșită din nori.',
  'sn16.3': 'Apropiați-vă de oameni ca luna: cu trupul și mintea retrase, mereu ca un nou-venit, niciodată cu asprime.',
  dhp413: 'Curat ca luna fără pată, limpede și neînnorat, cel care nu mai însetează după o nouă existență: pe acela îl numesc brahman.',
  iti27: 'Strălucirea tuturor stelelor nu face nici a șaisprezecea parte din strălucirea lunii. La fel, niciun merit lumesc nu se compară cu eliberarea inimii prin iubire.',
  dhp173: 'Cel ale cărui fapte rele sunt înlocuite de bine luminează lumea ca luna ieșită din nori.',
  dhp208: 'Urmează un om înțelept, învățat și statornic, așa cum luna urmează calea stelelor.',
  dhp387: 'Soarele strălucește ziua, luna luminează noaptea. Dar zi și noapte, neîncetat, strălucește Buddha.',
  'an1.51-60': 'Această minte este luminoasă, dar este întinată de tulburări venite în trecere.',
  dhp382: 'Chiar și un călugăr tânăr, dăruit învățăturii lui Buddha, luminează lumea ca luna ieșită din nori.',
};
const ALL = {
  dhp277: 'Toate cele condiționate sunt trecătoare. Când vezi asta cu înțelepciune, te desprinzi de suferință: aceasta este calea spre puritate.',
  dhp5: 'Niciodată ura nu se stinge prin ură. Ura se stinge prin iubire: aceasta este o lege străveche.',
  'sn36.12': 'Prin văzduh bat felurite vânturi: calde și reci, slabe și puternice. La fel, în acest trup se ivesc senzații: plăcute, dureroase și neutre.',
  dhp103: 'Cel mai mare învingător nu e cel care învinge un milion de oameni în luptă, ci acela care se învinge pe sine.',
  dhp122: 'Nu socoti binele prea mic. Strop cu strop se umple ulciorul, și puțin câte puțin se umple de bine cel atent.',
  'mn131#1': 'Nu alerga înapoi după trecut, nu aștepta viitorul. Ce a trecut a rămas în urmă, iar viitorul încă n-a sosit.',
  dhp80: 'Cei care irigă conduc apa, arcașii îndreaptă săgețile, dulgherii îndreaptă lemnul, iar înțelepții se stăpânesc pe ei înșiși.',
  dhp50: 'Nu căuta greșelile altora, ce au făcut sau n-au făcut. Privește doar la tine: ce ai făcut și ce ai lăsat nefăcut.',
  'snp1.8#1': 'Fie ca toate ființele să fie fericite!',
  dhp35: 'Greu de stăpânit, zglobie, se așază unde vrea: e bine să-ți domolești mintea. O minte domolită aduce fericire.',
  dhp81: 'Așa cum vântul nu clintește stânca, lauda și ocara nu îi clintesc pe înțelepți.',
  'ud1.10': 'În ce e văzut să fie doar ce e văzut; în ce e auzit, doar ce e auzit.',
  dhp276: 'Voi înșivă trebuie să faceți efortul. Cei treziți doar arată calea.',
  dhp2: 'Dacă vorbești sau acționezi cu gând curat, fericirea te urmează ca o umbră care nu te părăsește niciodată.',
  dhp201: 'Victoria naște dușmănie, iar cel învins doarme prost. Cel liniștit doarme în tihnă, lăsând în urmă și victoria, și înfrângerea.',
  'sn47.19': 'Având grijă de tine, ai grijă de ceilalți. Având grijă de ceilalți, ai grijă de tine.',
  dhp239: 'Înțeleptul își curăță petele treptat, puțin câte puțin, clipă de clipă, ca un meșter care topește argintul.',
  dhp54: 'Parfumul florilor nu merge împotriva vântului. Dar parfumul celui bun merge și împotriva vântului, în toate direcțiile.',
  'ud5.5': 'Oceanul are un singur gust, gustul sării. La fel, această învățătură are un singur gust, gustul libertății.',
  dhp223: 'Învinge mânia cu blândețe, răul cu bine, zgârcenia cu dăruire și minciuna cu adevăr.',
  dhp25: 'Prin efort și sârguință, prin reținere și stăpânire de sine, înțeleptul își clădește o insulă pe care apele nu o pot acoperi.',
  dhp282: 'Din meditație se naște înțelepciunea; fără meditație, ea se stinge. Cunoscând aceste două drumuri, al creșterii și al scăderii, trăiește astfel încât înțelepciunea să crească.',
  dhp252: 'Greșelile altora se văd ușor, ale tale se văd greu.',
  'mn131#2': 'Astăzi e ziua pentru efort. Cine știe, mâine poate veni moartea.',
  dhp100: 'Mai bun decât o mie de vorbe goale este un singur cuvânt cu sens, care îți aduce pace când îl auzi.',
  dhp369: 'Golește barca de apă! Golită, va pluti ușor.',
  dhp204: 'Sănătatea e cel mai mare dar, mulțumirea e cea mai mare avere, încrederea e cea mai bună rudă, iar stingerea e fericirea supremă.',
  dhp183: 'Să nu faci niciun rău, să cultivi binele, să-ți purifici mintea: aceasta este învățătura celor treziți.',
  'snp1.8#2': 'Așa cum o mamă și-ar apăra cu viața singurul copil, la fel deschide o inimă nemărginită pentru toate ființele.',
  dhp49: 'Albina ia nectarul și pleacă, fără să strice frumusețea și parfumul florii. Tot așa să treacă înțeleptul prin sat.',
  dhp228: 'N-a fost, nu va fi și nici acum nu există cineva care să fie doar lăudat sau doar învinuit.',
  dhp165: 'Prin tine însuți faci răul, prin tine însuți nu-l faci. Puritatea ține de fiecare: nimeni nu poate purifica pe altcineva.',
  dhp377: 'Așa cum iasomia își scutură florile ofilite, lăsați să cadă dorința și ura.',
  dhp21: 'Luarea-aminte e starea fără de moarte, nepăsarea e starea morții. Cei atenți nu mor, iar cei nepăsători sunt ca și morți.',
  'sn45.2': 'Prietenii buni, tovarășii buni sunt întreaga viață spirituală.',
  dhp222: 'Pe cel care își stăpânește mânia, ca pe un car scăpat de sub control, îl numesc adevărat vizitiu. Ceilalți doar țin hățurile.',
  dhp197: 'Să trăim fericiți, iubitori printre cei ostili. Printre oameni plini de vrăjmășie, să trăim cu iubire.',
  dhp43: 'O minte bine îndreptată îți face mai mult bine decât mama, tatăl sau orice altă rudă.',
  dhp170: 'Privește lumea ca pe o bulă, ca pe un miraj, și regele morții nu te va vedea.',
  'dn16': 'Trăiți fiindu-vă vouă înșivă insulă, vouă înșivă refugiu. Învățătura să vă fie insulă și refugiu.',
  dhp6: 'Când alții nu înțeleg, noi, cei care înțelegem, să ne înfrânăm. Așa se sting certurile.',
  dhp118: 'Dacă faci un bine, fă-l din nou și din nou. Pune-ți inima în el, căci adunarea binelui aduce bucurie.',
  dhp96: 'Mintea îi este liniștită, liniștite îi sunt vorba și fapta: cel eliberat prin cunoaștere e în pace.',
  dhp372: 'Nu e meditație adâncă fără înțelepciune, nici înțelepciune fără meditație adâncă. Cine le are pe amândouă e aproape de stingere.',
  dhp130: 'Toți se tem de violență, toți iubesc viața. Pune-te în locul celuilalt: nu ucide și nu îndemna la ucidere.',
  dhp348: 'Lasă trecutul, lasă viitorul, lasă prezentul, trecând dincolo de renaștere.',
  dhp76: 'Cel care îți arată greșelile e ca o călăuză spre o comoară ascunsă. Stai aproape de un asemenea om înțelept.',
  'snp1.8#3': 'Stând în picioare, mergând, șezând sau culcat, cât timp ești treaz, păstrează mereu în minte această iubire.',
  dhp216: 'Din sete se naște tristețea, din sete se naște teama. Cel liber de sete nu cunoaște tristețea, cu atât mai puțin teama.',
  dhp160: 'Tu îți ești propriul stăpân, căci cine altcineva ar putea fi? Stăpânindu-te bine pe tine, câștigi un stăpân greu de găsit.',
  dhp251: 'Nu e foc ca pofta, nu e crimă ca ura, nu e plasă ca rătăcirea, nu e râu ca setea.',
  dhp327: 'Bucură-te de luarea-aminte! Ai grijă de mintea ta! Ridică-te din groapă, ca un elefant împotmolit în mlaștină.',
  dhp111: 'Mai bine o singură zi trăită cu înțelepciune și în meditație decât o sută de ani fără înțelepciune și fără reculegere.',
  dhp224: 'Spune adevărul, nu te mânia și dă când ți se cere, chiar dacă ai puțin.',
  dhp205: 'Gustând nectarul singurătății și nectarul liniștii, ești fără neliniște și fără rău, bucurându-te de nectarul adevărului.',
  dhp362: 'Stăpânit în mâini, în picioare și în vorbă, cu bucurie lăuntrică, senin, singur și mulțumit: pe acela îl numesc călugăr.',
  dhp290: 'Dacă, renunțând la o fericire mică, vezi una mare, renunță la cea mică și privește spre cea mare.',
  dhp374: 'Ori de câte ori ești atent la ivirea și trecerea celor ce te alcătuiesc, simți încântare și bucurie.',
  dhp315: 'Ca o cetate de hotar, păzită pe dinăuntru și pe dinafară, așa păzește-te. Nu lăsa clipa să treacă.',
  dhp406: 'Neînvrăjbit printre cei învrăjbiți, potolit printre cei înarmați, neagățat printre cei care se agață: pe acela îl numesc brahman.',
  dhp354: 'Darul învățăturii întrece orice dar, gustul ei întrece orice gust, bucuria ei întrece orice bucurie.',
  dhp200: 'Să trăim fericiți, noi, cei care nu avem nimic. Bucuria ne va fi hrană, ca zeilor luminii.',
  dhp380: 'Tu îți ești stăpân, tu îți ești adăpost. Înfrânează-te, așa cum negustorul își strunește calul de soi.',
};
// Textul englezesc original (Bhikkhu Sujato), cuvânt cu cuvânt; „…” marchează versurile lăsate deoparte.
const EN = {
  dhp172: "He who once was heedless, but turned to heedfulness, shines upon this world like the moon freed from clouds.",
  'sn16.3': "Mendicants, you should approach families like the moon: withdrawn in body and mind, ever the newcomer, and never rude.",
  dhp413: "Pure as the spotless moon, clear and unclouded, they’ve ended relish for rebirth: that’s who I declare a brahmin.",
  iti27: "It’s like how the radiance of all the stars is not worth a sixteenth part of the moon’s radiance. … In the same way, of all the grounds for making worldly merit, none are worth a sixteenth part of the heart’s release by love.",
  dhp173: "Someone whose bad deed is supplanted by the good, shines upon this world, like the moon freed from clouds.",
  dhp208: "An attentive one, wise and learned, a behemoth of virtue, true to their vows, noble: follow a true and intelligent person such as this, as the moon tracks the path of the stars.",
  dhp387: "The sun blazes by day, the moon radiates at night … But all day and all night, the Buddha blazes with glory.",
  'an1.51-60': "This mind, mendicants, is radiant. But it is corrupted by visiting corruptions.",
  dhp382: "A young mendicant devoted to the Buddha’s teaching, shines upon this world, like the moon freed from clouds.",
  dhp277: "All conditions are impermanent—when this is seen with wisdom, one grows disillusioned with suffering: this is the path to purity.",
  dhp5: "For never is hatred laid to rest by hate, it’s laid to rest by love: this is an ancient teaching.",
  'sn36.12': "Mendicants, various winds blow in the atmosphere. … There are winds that are dusty and dustless, cool and warm, weak and strong. In the same way, various feelings arise in this body: pleasant, painful, and neutral feelings.",
  dhp103: "The supreme conqueror is not he who conquers a million men in battle, but he who conquers a single man: himself.",
  dhp122: "Think not lightly of goodness … The pot is filled with water falling drop by drop; the attentive one is filled with goodness piled up bit by bit.",
  'mn131#1': "Don’t run back to the past, don’t anticipate the future. What’s past is left behind, the future has not arrived …",
  dhp80: "While irrigators guide water, fletchers bend arrows straight, and carpenters bend timber straight, the astute tame themselves.",
  dhp50: "Don’t find fault with others, with what they’ve done or left undone. You should only watch yourself, what you’ve done or left undone.",
  'snp1.8#1': "May all beings be happy!",
  dhp35: "Hard to hold back, flighty, alighting where it will; it’s good to tame the mind; a tamed mind leads to bliss.",
  dhp81: "As the wind cannot stir a solid mass of rock, so too blame and praise do not affect the wise.",
  'ud1.10': "In the seen will be merely the seen; in the heard will be merely the heard …",
  dhp276: "You yourselves must do the work, the Realized Ones just show the way.",
  dhp2: "If with pure intent you speak or act, happiness follows you like a shadow that never leaves.",
  dhp201: "Victory breeds enmity; the defeated sleep badly. The peaceful sleep at ease, having left victory and defeat behind.",
  'sn47.19': "Looking after yourself, you look after others; and looking after others, you look after yourself.",
  dhp239: "A smart person would purge their own stains gradually, bit by bit, moment by moment, like a smith smelting silver.",
  dhp54: "The fragrance of flowers doesn’t spread upwind … but the fragrance of the good spreads upwind; a true person’s virtue spreads in every direction.",
  'ud5.5': "The ocean has just one taste, the taste of salt. In the same way, this teaching and training has one taste, the taste of freedom.",
  dhp223: "Defeat anger with kindness, villainy with virtue, stinginess with giving, and lies with truth.",
  dhp25: "By hard work and diligence, by restraint and by self-control, a smart person would build an island that the floods cannot overflow.",
  dhp282: "From meditation springs wisdom, without meditation, wisdom ends. Knowing these two paths—of progress and decline—you should conduct yourself so that wisdom grows.",
  dhp252: "It’s easy to see the faults of others, hard to see one’s own.",
  'mn131#2': "Today’s the day to keenly work—who knows, tomorrow may bring death!",
  dhp100: "Better than a thousand meaningless sayings is a single meaningful saying, hearing which brings you peace.",
  dhp369: "Bail out this boat, mendicant! When bailed out it will float lightly.",
  dhp204: "Health is the ultimate blessing; contentment, the ultimate wealth; trust is the ultimate family; extinguishment, the ultimate happiness.",
  dhp183: "Not to do any evil; to embrace the good; to purify one’s mind: this is the instruction of the Buddhas.",
  'snp1.8#2': "Even as a mother would protect with her life her child, her only child, so too for all creatures unfold a boundless heart.",
  dhp49: "A bee takes the nectar and moves on, doing no damage to the flower’s beauty and fragrance; and that’s how a sage should walk in the village.",
  dhp228: "There never was, nor will be, nor is there today, someone who is wholly praised or wholly blamed.",
  dhp165: "For it is by oneself that evil’s done … It’s by oneself that evil’s not done … Purity and impurity are personal matters, no one can purify another.",
  dhp377: "As a jasmine sheds its withered flowers, O mendicants, shed greed and hate.",
  dhp21: "Heedfulness is the state free of death; heedlessness is the state of death. The heedful do not die, while the heedless are like the dead.",
  'sn45.2': "Good friends, companions, and associates are the whole of the spiritual life.",
  dhp222: "When anger surges like a lurching chariot, keep it in check. That’s what I call a charioteer; others just hold the reins.",
  dhp197: "Let us live so very happily, loving among the hostile. Among hostile humans, let us live with love.",
  dhp43: "A rightly directed mind would do you more good than your mother or father or any other relative.",
  dhp170: "Look upon the world as a bubble or a mirage, then the King of Death won’t see you.",
  dn16: "So Ānanda, live as your own island, your own refuge, with no other refuge. Let the teaching be your island and your refuge, with no other refuge.",
  dhp6: "When others do not understand, let us, who do understand this, restrain ourselves in this regard; for that is how conflicts are laid to rest.",
  dhp118: "If you do something good, do it again and again, set your heart on it, for piling up goodness is joyful.",
  dhp96: "Their mind is peaceful, peaceful are their speech and deeds. Such a one is at peace, rightly freed through enlightenment.",
  dhp372: "No absorption for one without wisdom, no wisdom for one without absorption. But one with absorption and wisdom—they have truly drawn near to extinguishment.",
  dhp130: "All tremble at the rod, all love life. Treating others like oneself, neither kill nor incite to kill.",
  dhp348: "Let go of the past, let go of the future, let go of the present, having gone beyond rebirth.",
  dhp76: "Regard one who sees your faults as a guide to a hidden treasure. Stay close to one so intelligent and astute …",
  'snp1.8#3': "When standing, walking, sitting, or lying down while yet unweary, keep this ever in mind …",
  dhp216: "Sorrow springs from craving, fear springs from craving; one free from craving has no sorrow, let alone fear.",
  dhp160: "One is indeed the lord of oneself, for who else would be one’s lord? By means of a well-tamed self, one gains a lord that’s rare indeed.",
  dhp251: "There is no fire like greed, no crime like hate, no net like delusion, no river like craving.",
  dhp327: "Delight in diligence! Take good care of your mind! Pull yourself out of this pit, like an elephant sunk in a bog.",
  dhp111: "Better to live a single day wise and absorbed in meditation than to live a hundred years witless and lacking immersion.",
  dhp224: "Speak the truth, do not be angry, and give when asked, if only a little.",
  dhp205: "Having drunk the nectar of seclusion and the nectar of peace—free of stress, free of evil, drink the joyous nectar of truth.",
  dhp362: "One restrained in hand and foot, and in speech, the supreme restraint; happy inside, serene, solitary, content, I call a mendicant.",
  dhp290: "If by giving up material happiness one sees abundant happiness, the attentive would give up material happiness, seeing the abundant happiness.",
  dhp374: "Whenever they are mindful of the rise and fall of the aggregates, they feel rapture and joy …",
  dhp315: "As a frontier city is guarded inside and out, so you should ward yourselves—don’t let the moment pass you by.",
  dhp406: "Not fighting among those who fight, quenched among those who have taken up arms, not grasping among those who grasp: that’s who I declare a brahmin.",
  dhp354: "The gift of the teaching surmounts all other gifts; the taste of the teaching surmounts all other tastes; the joy of the teaching surmounts all other joys …",
  dhp200: "Let us live so very happily, we who have nothing. We shall feed on rapture, like the gods of sublime luminosity.",
  dhp380: "Self is indeed the lord of self … Self is indeed the home of self, so restrain yourself, as a merchant his thoroughbred steed.",
};
const BOOK = { dhp: 'Dhammapada', snp: 'Sutta Nipāta', iti: 'Itivuttaka', ud: 'Udāna', sn: 'Saṁyutta Nikāya', mn: 'Majjhima Nikāya', an: 'Aṅguttara Nikāya', dn: 'Dīgha Nikāya' };
const allK = Object.keys(ALL), moonK = Object.keys(MOON), mod = (a, n) => ((a % n) + n) % n;
// în zilele de uposatha, un citat despre lună și lumină; altfel, pe rând din toată colecția
export function quoteId(date) {
  const { n } = moonDay(date);
  return n !== null ? moonK[mod(n, moonK.length)] : allK[mod(Math.round(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 864e5), allK.length)];
}
// id poate veni dintr-un fișier importat: acceptăm doar cheile noastre, nu și cele moștenite, cum e „constructor”
export function quote(id) {
  const from = typeof id === 'string' && [MOON, ALL].find(x => Object.hasOwn(x, id)), text = from && from[id]; if (!text) return null;
  const uid = id.split('#')[0], [, b, num] = uid.match(/^([a-z]+)(.*)$/);
  return { text, en: EN[id], src: `${BOOK[b]} ${num === '1.51-60' ? '1.51' : num}`, url: `https://suttacentral.net/${uid}/en/sujato` };
}
