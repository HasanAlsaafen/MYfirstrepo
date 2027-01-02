// Built-in English texts. a = index of the right option, g = glossary (word -> Arabic).
const TEXTS = [
{ id: 'b1', title: 'The quiet cost of convenience', level: 'B2+', topic: 'Society',
  body: [
    'Ask anyone what technology has given them and the answer is usually time. Groceries arrive at the door, bills pay themselves, and a map tells us which corner to turn. Each of these services removes a small effort, and few of us would willingly go back to living without them.',
    'Yet the efforts we have shed were not always worthless. The walk to the shop was also a chance to greet a neighbour. Asking a stranger for directions, however awkward, reminded us that strangers are mostly kind. When such moments disappear one at a time, nobody notices the loss, because no single moment seemed important.',
    'Sociologists sometimes describe these brief exchanges as weak ties. They are not friendships, but they give people a sense of belonging to a place. A street where everyone recognises the baker feels safer than one where every parcel is left by an unseen driver.',
    'None of this is an argument for abandoning convenience. It is an argument for being deliberate about it. We might let an app handle the tedious errands and still choose, once or twice a week, to do something the slow way. The aim is not to save every possible minute, but to notice what the saved minutes are replacing.'
  ],
  g: { willingly: 'عن طيب خاطر، بإرادته', shed: 'تخلّص من، نزع عن نفسه', worthless: 'عديم القيمة', awkward: 'محرج، غير مريح', belonging: 'الانتماء', abandoning: 'التخلي عن', deliberate: 'متعمَّد، مدروس', tedious: 'ممل ومُضجر', errands: 'مشاوير، مهام صغيرة', parcel: 'طرد بريدي', unseen: 'غير مرئي', ties: 'روابط' },
  q: [
    { q: 'What is the writer\'s main point?', o: ['Convenience should be chosen with awareness of what it replaces.', 'Modern services save far less time than their users believe.', 'Technology has made neighbourhoods more dangerous than before.', 'People ought to stop using delivery services altogether.'], a: 0, why: 'الفقرة الأخيرة تنفي الدعوة إلى التخلي عن الراحة، وتدعو إلى التعمّد في استخدامها.' },
    { q: 'Why does the loss of small encounters go unnoticed?', o: ['Because people are too busy to remember them.', 'Because each one seemed unimportant by itself.', 'Because apps now offer similar kinds of contact.', 'Because most of them were unpleasant anyway.'], a: 1, why: 'النص يقول إن أحداً لا يلاحظ الخسارة لأن كل لحظة بمفردها لم تبدُ مهمة.' },
    { q: 'In the text, "weak ties" are best described as', o: ['friendships that have slowly faded.', 'contacts made through social networks.', 'brief exchanges that create a sense of belonging.', 'family links that are rarely maintained.'], a: 2, why: 'الروابط الضعيفة هنا ليست صداقات، لكنها تمنح شعوراً بالانتماء إلى المكان.' },
    { q: 'The word "shed" in paragraph two is closest in meaning to', o: ['hidden', 'shared', 'measured', 'got rid of'], a: 3, why: 'shed بمعنى تخلّص من الشيء، كما تتخلص الشجرة من أوراقها.' }
  ] },
{ id: 'b2', title: 'Why we forget what we read', level: 'B2+', topic: 'Learning',
  body: [
    'Many readers know the frustration of finishing a book, recommending it warmly, and then failing to explain a single argument from it a month later. It is tempting to blame a poor memory. More often, the fault lies in how we read.',
    'Reading smoothly creates an illusion of mastery. Because each sentence makes sense as it passes, we assume that it has been stored. Recognition, however, is much easier than recall. We may nod at a familiar idea on the page and still be unable to produce it once the page is closed.',
    'The remedy is uncomfortable but simple: close the book and try to say what you have just learned. The attempt feels clumsy, and it exposes gaps that rereading would have concealed. That very difficulty is what strengthens memory. Psychologists have repeatedly found that testing yourself is more effective than going over the same passage again.',
    'Spacing matters too. A short review tomorrow, another next week, and a third next month will outperform a single long evening of study. Forgetting a little between sessions is not a sign of failure. It is precisely what makes the next act of remembering worthwhile.'
  ],
  g: { frustration: 'إحباط', tempting: 'مُغرٍ', illusion: 'وهم', mastery: 'إتقان', recognition: 'التعرّف (على شيء مألوف)', recall: 'الاستحضار من الذاكرة', remedy: 'علاج، حل', clumsy: 'أخرق، غير متقن', exposes: 'يكشف', concealed: 'أخفى', outperform: 'يتفوق على', precisely: 'بالضبط', worthwhile: 'جدير بالعناء' },
  q: [
    { q: 'According to the writer, why do we usually forget what we read?', o: ['Our memory weakens as we grow older.', 'We read in a way that does not build recall.', 'Most books contain too many arguments.', 'We choose books that do not interest us.'], a: 1, why: 'النص ينفي أن السبب ضعف الذاكرة ويرده إلى طريقة القراءة.' },
    { q: 'What does the writer say about recognition?', o: ['It is easier than producing an idea from memory.', 'It is the most reliable sign of learning.', 'It only develops after several reviews.', 'It matters more than recall in the long run.'], a: 0, why: 'التعرّف أسهل بكثير من الاستحضار، ولذلك يخدعنا.' },
    { q: 'Why is the difficulty of testing yourself useful?', o: ['It makes reading feel more entertaining.', 'It shortens the time needed for study.', 'It proves that the book was hard.', 'It is what makes the memory stronger.'], a: 3, why: 'الجملة صريحة: الصعوبة نفسها هي ما يقوّي الذاكرة.' },
    { q: 'What is the writer\'s attitude to forgetting between sessions?', o: ['It should be avoided at any cost.', 'It shows that the method has failed.', 'It is a natural part of effective review.', 'It happens only to careless readers.'], a: 2, why: 'النسيان القليل بين الجلسات هو ما يجعل الاستذكار التالي مجدياً.' }
  ] },
{ id: 'b3', title: 'When systems fail politely', level: 'C1', topic: 'Technology',
  body: [
    'Engineers are fond of saying that everything fails eventually. What distinguishes a resilient system from a fragile one is not the absence of faults but the manner in which they are absorbed. A well-designed service loses a server and carries on, slightly slower, while its users remain oblivious.',
    'This principle, often called graceful degradation, requires an unusual kind of imagination. Designers must picture their own work broken in dozens of ways and decide in advance what may be sacrificed. An online shop, for instance, can survive without personalised suggestions, but not without a working payment page. Ranking such priorities forces a team to articulate what the product is really for.',
    'The most troublesome failures are seldom dramatic. A machine that stops completely is easy to detect and replace. One that responds slowly, or returns plausible but incorrect results, may go unnoticed for weeks while the damage spreads. Partial failure is therefore more insidious than total collapse.',
    'For that reason, some companies deliberately introduce faults into their own systems during working hours. The practice sounds reckless, yet its logic is sound. A weakness discovered on a calm afternoon, with the whole team present, is far cheaper than the same weakness revealed at midnight by an angry customer.'
  ],
  g: { resilient: 'مرن، قادر على الصمود', fragile: 'هش', absorbed: 'امتُصّ، استُوعب', oblivious: 'غافل، غير مدرك', graceful: 'سلس، رشيق', degradation: 'تراجع تدريجي في الأداء', sacrificed: 'ضُحّي به', articulate: 'يعبّر بوضوح عن', seldom: 'نادراً', plausible: 'معقول في ظاهره', insidious: 'خبيث، يضر خفية', reckless: 'متهور', sound: 'سليم، منطقي (صفة)' },
  q: [
    { q: 'What makes a system resilient, according to the text?', o: ['It is built from parts that never fail.', 'It is monitored by a large team.', 'It handles faults without disrupting its users.', 'It is replaced before faults appear.'], a: 2, why: 'الفارق ليس غياب الأعطال، بل الطريقة التي يستوعبها بها النظام.' },
    { q: 'Why does the writer mention an online shop?', o: ['To show that some features matter more than others.', 'To prove that personalised suggestions are useless.', 'To criticise shops that rely on one server.', 'To explain how payments are processed.'], a: 0, why: 'المثال يوضح ترتيب الأولويات: ما الذي يمكن التضحية به وما الذي لا يمكن.' },
    { q: 'Partial failure is called "insidious" because it', o: ['destroys the system immediately.', 'can cause harm for a long time before it is noticed.', 'affects only the oldest machines.', 'is usually caused by careless users.'], a: 1, why: 'insidious تصف الضرر الذي ينتشر خفية دون أن يُلاحظ.' },
    { q: 'What justifies introducing faults on purpose?', o: ['It trains customers to expect problems.', 'It reduces the number of engineers needed.', 'It satisfies legal requirements for testing.', 'It reveals weaknesses when fixing them is cheaper.'], a: 3, why: 'اكتشاف الضعف في وقت هادئ وبحضور الفريق أقل كلفة بكثير.' }
  ] },
{ id: 'b4', title: 'The olive tree\'s long memory', level: 'C1', topic: 'Environment',
  body: [
    'Few crops ask for as much patience as the olive. A young tree may take several years to bear a meaningful harvest, and decades to reach its full yield. Whoever plants one is, in effect, making a promise to people not yet born.',
    'Around the Mediterranean, this long horizon has shaped far more than agriculture. Families date events by good and poor harvests, and the autumn picking draws together relatives who may hardly meet during the rest of the year. The work is repetitive and often exhausting, but it is remembered with an affection seldom granted to easier tasks.',
    'The tree itself is remarkably frugal. Its narrow, silvery leaves limit the water it loses, and its roots exploit thin, stony soil that would defeat more demanding plants. Even when the trunk is cut or burned, fresh shoots frequently emerge from the base, which is why some living trees are thought to be many centuries old.',
    'Such endurance should not be mistaken for invulnerability. Warmer winters can disrupt flowering, and prolonged drought reduces both the quantity and the quality of the oil. The olive has outlived many of the societies that cultivated it. Whether it continues to thrive will depend, to a considerable extent, on choices made within a single human lifetime.'
  ],
  g: { bear: 'يثمر، يحمل', yield: 'إنتاج، غلّة', horizon: 'أفق (زمني)', affection: 'مودة، حنين', granted: 'مُنح', frugal: 'مقتصد، قليل الاستهلاك', exploit: 'يستفيد من، يستغل', shoots: 'براعم، فروع جديدة', endurance: 'قدرة على التحمل', invulnerability: 'مناعة من الأذى', prolonged: 'طويل الأمد', drought: 'جفاف', cultivated: 'زرع واعتنى بـ', thrive: 'يزدهر' },
  q: [
    { q: 'Why is planting an olive tree compared to a promise?', o: ['Farmers sign agreements before planting.', 'Its full benefit reaches later generations.', 'The tree must be watered every day.', 'Its fruit is traditionally given away.'], a: 1, why: 'الشجرة تحتاج عقوداً لتبلغ ذروة إنتاجها، فينتفع بها من لم يولد بعد.' },
    { q: 'What does the text suggest about the harvest?', o: ['It is valued despite being hard work.', 'It is disappearing from family life.', 'It is easier than other farm work.', 'It is mostly done by hired workers.'], a: 0, why: 'العمل مرهق ومتكرر، لكنه يُذكر بمودة.' },
    { q: 'The tree is described as "frugal" because it', o: ['produces very little fruit.', 'grows only a few leaves.', 'survives with limited resources.', 'costs little to buy.'], a: 2, why: 'أوراقها تقلل فقد الماء وجذورها تكتفي بتربة فقيرة.' },
    { q: 'What is the purpose of the final paragraph?', o: ['To celebrate the age of the oldest trees.', 'To compare olive oil from different regions.', 'To argue that societies should plant other crops.', 'To warn that even a hardy tree is at risk.'], a: 3, why: 'القدرة على التحمل لا تعني المناعة، ومستقبل الشجرة مرتبط بقراراتنا.' }
  ] }
];

// C1 word pack: word | part of speech | Arabic meaning | example containing the exact word
const PACK = `acknowledge|v|يُقرّ، يعترف بـ|Few leaders acknowledge their mistakes in public.
adverse|adj|ضار، غير مواتٍ|The flight was cancelled because of adverse weather.
advocate|v|يدعو إلى، يناصر|Many doctors advocate regular walking.
allocate|v|يخصّص|We must allocate more time to testing.
ambiguous|adj|غامض، يحتمل أكثر من معنى|The contract contains an ambiguous sentence.
ample|adj|وافر، أكثر من كافٍ|There is ample evidence to support this claim.
anticipate|v|يتوقع ويستعد لـ|We did not anticipate so many questions.
apprehensive|adj|قلق، متوجّس|She felt apprehensive about the interview.
arbitrary|adj|اعتباطي، بلا أساس|The deadline seemed arbitrary and unfair.
assertion|n|تأكيد، زعم|His assertion was not supported by the data.
bias|n|تحيّز|The survey was criticised for its bias.
bolster|v|يعزّز|New figures bolster the case for reform.
coherent|adj|مترابط، متماسك|Her essay presents a coherent argument.
coincide|v|يتزامن مع|The meeting will coincide with the holiday.
commence|v|يبدأ (رسمي)|Work will commence next Monday.
compelling|adj|مقنع بقوة|He gave a compelling reason to stay.
comply|v|يمتثل لـ|All staff must comply with the safety rules.
comprehensive|adj|شامل|The guide offers a comprehensive overview.
concede|v|يُسلّم بـ، يقرّ على مضض|The manager had to concede that the plan had failed.
consensus|n|إجماع، توافق|There is no consensus on the best method.
constraint|n|قيد|Time was the main constraint on the project.
contradict|v|يناقض|The two reports contradict each other.
controversial|adj|مثير للجدل|The new law remains controversial.
convey|v|ينقل (معنى أو شعوراً)|A short message can convey a lot of warmth.
credible|adj|موثوق، قابل للتصديق|We need a credible source for this number.
crucial|adj|حاسم|Sleep is crucial for memory.
curb|v|يكبح، يحدّ من|The city wants to curb traffic noise.
daunting|adj|مهيب، يبعث على الرهبة|Learning a language can seem daunting at first.
depict|v|يصوّر، يصف|The novel seeks to depict village life.
deteriorate|v|يتدهور|His health began to deteriorate last winter.
diminish|v|يتضاءل، يقلّل|The noise did not diminish until midnight.
discrepancy|n|تفاوت، تناقض في الأرقام|The auditor found a discrepancy in the accounts.
disrupt|v|يعطّل، يُربك|A strike could disrupt train services.
diverse|adj|متنوع|The team brings together diverse skills.
elaborate|v|يفصّل، يتوسّع في الشرح|Could you elaborate on your second point?
elusive|adj|صعب المنال|A simple solution has proved elusive.
emerge|v|يظهر، يبرز|Clear patterns began to emerge from the data.
emphasise|v|يشدّد على|Teachers emphasise the value of practice.
encounter|v|يواجه، يصادف|New users often encounter the same error.
endeavour|n|مسعى، جهد جاد|Writing a book is a lonely endeavour.
enhance|v|يحسّن، يعزّز|Good lighting can enhance any room.
erratic|adj|متقلب، غير منتظم|The server showed erratic behaviour all day.
exacerbate|v|يفاقم|Shouting will only exacerbate the problem.
exceed|v|يتجاوز|Costs must not exceed the budget.
explicit|adj|صريح، واضح|She gave explicit instructions to the team.
feasible|adj|ممكن التنفيذ|The plan is ambitious but feasible.
fluctuate|v|يتذبذب|Prices fluctuate with the season.
foster|v|ينمّي، يرعى|Small groups foster honest discussion.
hinder|v|يعيق|Poor planning can hinder progress.
implement|v|ينفّذ، يطبّق|It took a year to implement the new system.
implication|n|تبعة، دلالة ضمنية|Consider every implication before you decide.
incentive|n|حافز|A bonus is a strong incentive to finish early.
inevitable|adj|حتمي|Some delay was inevitable.
inherent|adj|متأصّل، ملازم|Every investment carries an inherent risk.
integrity|n|نزاهة، سلامة|She is respected for her integrity.
intricate|adj|معقّد دقيق التفاصيل|The door was covered with intricate carving.
legitimate|adj|مشروع|They raised a legitimate concern.
lucrative|adj|مُربح|He left a lucrative job to teach.
meticulous|adj|دقيق شديد العناية|The report was the result of meticulous research.
mitigate|v|يخفّف من (أثر)|Trees help to mitigate the summer heat.
notion|n|فكرة، تصوّر|He rejected the notion that talent is enough.
obsolete|adj|متقادم، خارج الاستخدام|That device is now obsolete.
outcome|n|نتيجة، محصّلة|Nobody could predict the outcome.
overlook|v|يغفل عن|It is easy to overlook small errors.
paramount|adj|بالغ الأهمية|In a hospital, hygiene is paramount.
perceive|v|يدرك، ينظر إلى|People perceive the same event differently.
persistent|adj|مثابر، مستمر|A persistent cough should be checked.
pervasive|adj|منتشر في كل مكان|Smartphones have become pervasive.
pragmatic|adj|عملي، واقعي|We need a pragmatic approach to this issue.
preliminary|adj|أوّلي، تمهيدي|The preliminary results look promising.
prevalent|adj|شائع، سائد|This mistake is prevalent among beginners.
profound|adj|عميق|The book had a profound effect on me.
prompt|v|يدفع إلى، يحثّ|The news may prompt a public debate.
reluctant|adj|متردد، غير راغب|He was reluctant to ask for help.
resolve|v|يحلّ، يعزم|They managed to resolve the dispute quietly.
robust|adj|متين، قوي|The software needs a robust backup system.
scrutiny|n|تدقيق، فحص دقيق|The decision came under public scrutiny.
stem from|phr v|ينبع من|Most of these errors stem from poor communication.
subtle|adj|دقيق، غير ظاهر|There is a subtle difference between the two words.
surpass|v|يفوق، يتخطى|Sales are expected to surpass last year's record.
sustain|v|يحافظ على، يديم|It is hard to sustain attention for hours.
tangible|adj|ملموس|The project has produced tangible benefits.
undermine|v|يقوّض|Constant criticism can undermine confidence.
unprecedented|adj|غير مسبوق|The storm caused unprecedented damage.
versatile|adj|متعدد الاستخدامات أو المهارات|She is a versatile engineer.
viable|adj|قابل للحياة أو النجاح|Solar power is now a viable option.
vulnerable|adj|معرّض للخطر، هش|Old systems are vulnerable to attack.
warrant|v|يستدعي، يبرّر|These symptoms warrant a visit to the doctor.
widespread|adj|واسع الانتشار|The idea has gained widespread support.
yield|v|يُنتج، يُثمر|The experiment did not yield clear results.`.split('\n').map(l => { const [w, pos, m, c] = l.split('|'); return { w, pos, m, c }; });

const TF = ['True', 'False', 'Not given'];
TEXTS.push(
{ id: 'b5', title: 'The case for walking meetings', level: 'B2+', topic: 'Work',
  body: ['Most meetings take place around a table, and most people leave them feeling slightly worse than when they arrived. A growing number of companies are trying a modest alternative: they hold some of their conversations on foot.',
    'Supporters claim several advantages. Walking raises the heart rate gently, which helps people stay alert. Moving side by side also removes the tension of facing someone across a desk, so difficult topics become easier to raise. In one frequently quoted American study, participants produced more creative ideas while walking than while sitting.',
    'The format has obvious limits. A group of more than three soon breaks into separate conversations, and nobody can consult a spreadsheet on a busy pavement. Colleagues with limited mobility may feel excluded unless an equally good option is offered. Confidential matters, needless to say, are better kept indoors.',
    'Walking meetings are therefore best seen as one tool among many. They suit open questions, early ideas and personal conversations. When a decision depends on detailed figures, the table still wins.'],
  g: { modest: 'متواضع، بسيط', alert: 'متيقظ', tension: 'توتر', consult: 'يرجع إلى، يستشير', pavement: 'رصيف', mobility: 'القدرة على الحركة', excluded: 'مُستبعَد', confidential: 'سرّي', figures: 'أرقام' },
  q: [{ q: 'Walking side by side makes sensitive subjects easier to discuss.', o: TF, a: 0, why: 'يذكر النص أن السير جنباً إلى جنب يزيل توتر المواجهة، فتسهل إثارة المواضيع الصعبة.' },
    { q: 'The American study was carried out in a large technology company.', o: TF, a: 2, why: 'يذكر النص الدراسة ونتيجتها فقط، ولا يقول أين أُجريت.' },
    { q: 'Walking meetings work best with groups of five or six.', o: TF, a: 1, why: 'أي مجموعة تزيد على ثلاثة تنقسم إلى أحاديث منفصلة.' },
    { q: 'What is the writer\'s conclusion?', o: ['Walking meetings should replace traditional ones.', 'Walking meetings are useful for certain purposes only.', 'Walking meetings are mainly good for health.', 'Walking meetings waste time in most companies.'], a: 1, why: 'الفقرة الأخيرة تصفها بأنها أداة بين أدوات كثيرة.' }] },
{ id: 'b6', title: 'What a second language does to the first', level: 'B2+', topic: 'Language',
  body: ['Learners usually worry about how their mother tongue interferes with a new language. Far fewer notice that the influence also runs in the opposite direction.',
    'Researchers have observed that people who use a second language daily begin to hesitate over words they have known since childhood. They borrow expressions, translate idioms literally, or adopt foreign sentence patterns without realising it. This does not mean that the first language is being lost. The two systems share the same mind, and each remains active even when only one is being spoken.',
    'There are gains as well. Studying foreign grammar often makes speakers aware of rules in their own language that they had followed unconsciously. Many report that they write more carefully in both languages, because they have learned to question whether a sentence says exactly what they intend.',
    'The practical lesson is simple. A language that is rarely used grows slower, not weaker, and a few weeks of regular reading are generally enough to restore its fluency. Those who want to keep both languages strong should give each of them a real job to do.'],
  g: { interferes: 'يتداخل، يتدخل', hesitate: 'يتردد', borrow: 'يستعير', idioms: 'تعابير اصطلاحية', literally: 'حرفياً', adopt: 'يتبنى', unconsciously: 'دون وعي', intend: 'يقصد', restore: 'يستعيد', fluency: 'طلاقة' },
  q: [{ q: 'What does the first paragraph suggest?', o: ['Most learners overlook one direction of influence.', 'The mother tongue has no effect on a new language.', 'Learners worry too little about their progress.', 'A new language always damages the first.'], a: 0, why: 'قليلون ينتبهون إلى أن التأثير يسير في الاتجاه المعاكس أيضاً.' },
    { q: 'Hesitating over familiar words shows that the first language is disappearing.', o: TF, a: 1, why: 'النص ينفي ذلك صراحة: لا يعني هذا أن اللغة الأولى تُفقد.' },
    { q: 'Learning foreign grammar can make people', o: ['forget the rules of their own language.', 'avoid writing in their first language.', 'notice rules they already followed.', 'speak both languages more quickly.'], a: 2, why: 'دراسة النحو الأجنبي تكشف قواعد كانوا يتبعونها دون وعي.' },
    { q: 'Children recover a neglected language faster than adults.', o: TF, a: 2, why: 'لا يقارن النص بين الأطفال والبالغين.' }] },
{ id: 'b7', title: 'The hidden labour of maintenance', level: 'C1', topic: 'Society',
  body: ['We celebrate inventors and largely ignore the people who keep their inventions running. Bridges are opened with ceremonies; nobody cuts a ribbon when the same bridge is repainted. This imbalance shapes budgets as well as headlines, and it is costly.',
    'Maintenance is easily postponed because its benefits are invisible. When it succeeds, nothing happens: the lift works, the water is clean, the website loads. A manager who cuts the maintenance budget may therefore appear efficient for years, while the consequences accumulate quietly for a successor to discover.',
    'Software offers a striking illustration. Much of the effort devoted to a program is spent after its release, on correcting faults, adapting to new devices and clarifying code that nobody fully understands any longer. Developers call the burden of neglected work technical debt, and the metaphor is apt: small shortcuts are borrowed time, and the interest grows.',
    'Some historians of technology have urged us to shift our attention from innovation to use. Their point is not that novelty is worthless, but that a society which rewards only new things will eventually struggle to keep any of them working.'],
  g: { imbalance: 'اختلال في التوازن', postponed: 'يؤجَّل', accumulate: 'يتراكم', successor: 'خَلَف، من يأتي بعده', striking: 'لافت', burden: 'عبء', neglected: 'مُهمَل', apt: 'ملائم، في محله', shortcuts: 'طرق مختصرة', novelty: 'جِدّة، شيء جديد', urged: 'حثّ' },
  q: [{ q: 'Why does the writer mention a ribbon?', o: ['To describe how bridges are built.', 'To show that upkeep receives little recognition.', 'To criticise expensive public ceremonies.', 'To explain why bridges need paint.'], a: 1, why: 'المقارنة تبيّن أن الافتتاح يُحتفى به بينما تمر الصيانة دون تقدير.' },
    { q: 'Cutting maintenance can make a manager look good because', o: ['the savings are given to staff.', 'customers prefer new services.', 'the harm appears only later.', 'repairs are always unnecessary.'], a: 2, why: 'العواقب تتراكم بهدوء ليكتشفها من يأتي بعده.' },
    { q: 'The word "interest" in paragraph three refers to', o: ['curiosity about new technology.', 'the growing cost of delayed work.', 'money earned by developers.', 'attention from the public.'], a: 1, why: 'المعنى مستعار من الفائدة على الدَّين: الكلفة تكبر مع الوقت.' },
    { q: 'The historians mentioned believe that innovation has no value.', o: TF, a: 1, why: 'يوضح النص أن قصدهم ليس أن الجديد بلا قيمة.' }] },
{ id: 'b8', title: 'Why experts disagree', level: 'C1', topic: 'Science',
  body: ['When two specialists contradict each other on television, viewers often conclude that at least one of them must be incompetent or dishonest. The reality is usually less dramatic and more instructive.',
    'Experts may start from the same evidence and still diverge, because evidence rarely speaks for itself. One economist gives greater weight to unemployment, another to inflation. Neither is misreading the numbers; they are ranking risks differently. Disagreements of this kind concern values as much as facts, and further data alone will not settle them.',
    'Other disputes arise from genuine uncertainty. Early studies tend to be small, and small studies produce scattered results. As research accumulates, the range of plausible answers narrows. A field that never disagreed would be suspicious, since debate is precisely the mechanism by which errors are exposed.',
    'For the ordinary listener, the useful question is not who sounds more confident, but how each speaker responds to being wrong. Those who can state what evidence would change their mind deserve more trust than those who cannot imagine any.'],
  g: { incompetent: 'غير كفء', instructive: 'مفيد، فيه عبرة', diverge: 'يتباين، يفترق', weight: 'وزن، أهمية', unemployment: 'بطالة', inflation: 'تضخم', settle: 'يحسم', disputes: 'خلافات', scattered: 'متناثر', plausible: 'معقول', narrows: 'يضيق', suspicious: 'مثير للشك' },
  q: [{ q: 'The two economists disagree because they', o: ['use different sets of data.', 'have made mistakes in calculation.', 'consider different risks more important.', 'represent different political parties.'], a: 2, why: 'لا يخطئ أيٌّ منهما في قراءة الأرقام، بل يرتّبان المخاطر بصورة مختلفة.' },
    { q: 'More data will always end a disagreement between experts.', o: TF, a: 1, why: 'الخلافات القائمة على القيم لا تحسمها البيانات وحدها.' },
    { q: 'According to the text, debate within a field is', o: ['a way of finding mistakes.', 'a sign of dishonesty.', 'harmful to public trust.', 'common only in economics.'], a: 0, why: 'النقاش هو الآلية التي تنكشف بها الأخطاء.' },
    { q: 'Whom should a listener trust more?', o: ['The speaker who sounds most certain.', 'The speaker who has published most.', 'The speaker who avoids giving opinions.', 'The speaker who can say what would change their view.'], a: 3, why: 'الخاتمة تجعل معيار الثقة هو الاستعداد لتغيير الرأي أمام الدليل.' }] },
{ id: 'b9', title: 'Cities that listen to water', level: 'C1', topic: 'Environment',
  body: ['For most of the twentieth century, engineers treated rain in cities as a nuisance to be removed as quickly as possible. Streets were sealed with asphalt, streams were buried in pipes, and water was hurried towards the nearest river. The approach worked until the storms outgrew the pipes.',
    'An alternative, sometimes described as the sponge city, reverses the logic. Instead of expelling water, it slows it down and lets the ground absorb it. Parks are shaped to flood safely for a few hours, roofs are planted, and hard surfaces are replaced with porous ones. The stored water can later cool the streets or feed the trees.',
    'Such measures are not a cure for everything. Absorbent ground eventually reaches its limit, and an exceptional storm may still overwhelm it. Maintenance is demanding, because porous paving clogs with dirt if it is neglected. Critics add that new parks can raise property prices and push poorer residents away.',
    'Even so, the idea has an appeal that pipes lack. A drain is useful only when it rains, whereas a park earns its place every day. Projects that offer daily pleasure tend to survive changes of government, and that may prove to be their greatest strength.'],
  g: { nuisance: 'مصدر إزعاج', sealed: 'أُغلق بإحكام', expelling: 'طرد', absorb: 'يمتص', porous: 'مسامي، يسمح بنفاذ الماء', overwhelm: 'يُغرق، يفوق القدرة', clogs: 'ينسدّ', residents: 'سكان', appeal: 'جاذبية', drain: 'مصرف مياه', whereas: 'في حين أن' },
  q: [{ q: 'What was the traditional aim of city engineers?', o: ['To store rain for dry months.', 'To move rainwater away fast.', 'To keep streams above ground.', 'To cool the streets in summer.'], a: 1, why: 'كان المطر يُعامل كمصدر إزعاج ينبغي التخلص منه بأسرع ما يمكن.' },
    { q: 'Porous paving needs regular care.', o: TF, a: 0, why: 'يذكر النص أنه ينسد بالأوساخ إذا أُهمل.' },
    { q: 'Sponge cities cost less to build than pipe systems.', o: TF, a: 2, why: 'لا يقارن النص كلفة البناء بين النظامين.' },
    { q: 'Why might these projects last?', o: ['They are protected by international law.', 'They stop every kind of flood.', 'People benefit from them all the time.', 'They are cheap to maintain.'], a: 2, why: 'المتنزه يثبت فائدته كل يوم، لا عند المطر فقط.' }] },
{ id: 'b10', title: 'The first ninety seconds', level: 'B2+', topic: 'Communication',
  body: ['People decide very quickly whether a presentation deserves their attention. Speakers who begin with their job title, the agenda and an apology for the slides have often lost the room before the first useful sentence.',
    'A stronger opening answers the question that every listener is silently asking: why should I care? It may be a surprising figure, a short story, or a problem the audience will recognise from their own week. Whatever form it takes, it should lead directly to the main message. A joke that has nothing to do with the topic merely delays it.',
    'Preparation matters most at this stage, because nervousness is at its peak. Many experienced speakers memorise only their first two sentences and their last one, and speak freely in between. Knowing exactly how to start gives them time to settle.',
    'Silence is the final tool. Pausing for a moment before speaking feels uncomfortable to the presenter, yet it signals confidence to everyone else. The audience stops moving, looks up, and waits. That is precisely the moment to begin.'],
  g: { deserves: 'يستحق', agenda: 'جدول الأعمال', apology: 'اعتذار', recognise: 'يتعرّف على', merely: 'فحسب، ليس إلا', peak: 'ذروة', memorise: 'يحفظ غيباً', settle: 'يهدأ، يستقر', pausing: 'التوقف لحظة', signals: 'يدلّ على، يشير إلى' },
  q: [{ q: 'Which opening would the writer recommend?', o: ['An outline of the whole talk.', 'A funny story on another subject.', 'A problem that listeners know well.', 'An explanation of who the speaker is.'], a: 2, why: 'الافتتاح القوي قد يكون مشكلة يعرفها الجمهور من أسبوعه.' },
    { q: 'Experienced speakers learn the entire talk by heart.', o: TF, a: 1, why: 'يحفظ كثير منهم الجملتين الأوليين والأخيرة فقط.' },
    { q: 'Speakers are usually most nervous at the beginning.', o: TF, a: 0, why: 'يقول النص إن التوتر في هذه المرحلة يبلغ ذروته.' },
    { q: 'A pause before speaking', o: ['makes the audience impatient.', 'shows that the speaker forgot the text.', 'should last at least ten seconds.', 'makes the speaker seem confident.'], a: 3, why: 'الصمت القصير غير مريح للمتحدث، لكنه يوحي بالثقة للآخرين.' }] }
);

// Phrasal verbs: base form | Arabic meaning
const PHRASAL = Object.fromEntries(`account for|يفسّر، يشكّل نسبة من
act on|يتصرف بناءً على
act up|يتعطل، يسيء التصرف
add up|يبدو منطقياً، يتراكم
aim at|يستهدف
back down|يتراجع عن موقفه
back off|يبتعد، يتراجع
back up|يدعم، ينسخ احتياطياً
bear out|يؤكد صحة
bear with|يصبر على
blow over|يهدأ، ينقضي
blow up|ينفجر، يضخّم
boil down to|يتلخص في
break away|ينفصل عن
break down|يتعطل، ينهار، يحلّل إلى أجزاء
break in|يقتحم، يقاطع
break into|يقتحم
break off|يقطع، ينهي فجأة
break out|يندلع، يتفشى
break through|يخترق، يتجاوز
break up|ينفصل، يتفكك
bring about|يُحدث، يتسبب في
bring back|يعيد، يذكّر بـ
bring down|يخفض، يُسقط
bring forward|يقدّم موعداً
bring in|يُدخل، يستحدث
bring on|يسبب
bring out|يُظهر، يُصدر
bring up|يربّي، يطرح موضوعاً
brush off|يتجاهل
brush up on|يراجع ليستعيد مهارته
build up|يتراكم، يبني تدريجياً
burn out|يُنهَك، ينطفئ
call for|يتطلب، يدعو إلى
call off|يلغي
call on|يناشد، يزور
call up|يتصل بـ، يستدعي
calm down|يهدأ، يهدّئ
care for|يعتني بـ
carry off|ينجح في أمر صعب
carry on|يستمر، يواصل
carry out|ينفّذ، يُجري
carry over|يرحّل، يمتد إلى
catch on|ينتشر، يفهم
catch up|يلحق بـ، يعوّض ما فاته
check in|يسجّل الوصول
check out|يتفحص، يغادر الفندق
cheer up|يبتهج، يُبهج
clear up|يوضّح، يرتّب، يصحو الجو
close down|يغلق نهائياً
come about|يحدث
come across|يصادف، يعطي انطباعاً
come along|يرافق، يتقدم
come apart|يتفكك
come around|يغيّر رأيه، يستعيد وعيه
come back|يعود
come by|يحصل على
come down to|يتوقف على، يتلخص في
come down with|يُصاب بمرض
come forward|يتقدّم لتقديم المساعدة أو المعلومات
come from|ينحدر من، ينشأ عن
come into|يرث، يدخل في
come off|ينجح، ينفصل
come out|يصدر، يظهر
come over|يزور، ينتابه
come through|ينجو من، يجتاز
come up|يُطرح، يطرأ
come up against|يواجه عقبة
come up with|يبتكر، يتوصل إلى
cope with|يتعامل مع، يتحمل
count on|يعتمد على
crack down on|يتشدد مع، يقمع
cross out|يشطب
cut back on|يقلل من
cut down on|يقلل من
cut off|يقطع، يعزل
cut out|يستبعد، يتوقف عن
deal with|يتعامل مع، يتناول
die down|يهدأ تدريجياً
die out|ينقرض
do away with|يتخلص من، يلغي
do without|يستغني عن
drag on|يطول أكثر من اللازم
draw on|يستند إلى، يستفيد من
draw up|يصوغ، يُعدّ وثيقة
dress up|يتأنق
drop by|يمرّ زائراً
drop off|يوصل، يغفو، ينخفض
drop out|ينسحب من الدراسة
dwell on|يطيل التفكير في
ease off|يخفّ
eat out|يأكل خارج المنزل
embark on|يشرع في
end up|ينتهي به الأمر إلى
face up to|يواجه بشجاعة
fall apart|ينهار، يتفكك
fall back on|يلجأ إلى كبديل
fall behind|يتخلف عن
fall for|ينخدع بـ، يُغرم بـ
fall out|يتخاصم مع، يتساقط
fall through|يفشل، لا يتم
figure out|يفهم، يكتشف الحل
fill in|يملأ نموذجاً، ينوب عن
fill out|يملأ نموذجاً
fill up|يملأ تماماً
find out|يكتشف، يعرف
fit in|ينسجم، يجد وقتاً لـ
follow through|يُتمّ حتى النهاية
follow up|يتابع
get across|يوصل فكرة
get ahead|يتقدم، ينجح
get along|ينسجم مع
get around|يتجول، يتحايل على
get at|يلمّح إلى، يصل إلى
get away|يهرب، يأخذ إجازة
get away with|يفلت من العقاب
get back|يعود، يستعيد
get by|يتدبر أمره
get down to|يبدأ بجدية
get into|يدخل في، يهتم بـ
get off|ينزل من، يغادر
get on|يركب، ينسجم مع
get on with|يواصل، ينسجم مع
get out of|يتملص من، يخرج من
get over|يتعافى من، يتجاوز
get rid of|يتخلص من
get through|يجتاز، ينهي
get together|يجتمع
get up|ينهض من النوم
give away|يهب مجاناً، يفشي
give back|يعيد
give in|يستسلم، يرضخ
give off|يبعث رائحة أو حرارة
give out|يوزّع، ينفد
give rise to|يؤدي إلى، ينشأ عنه
give up|يستسلم، يقلع عن
go about|يباشر، يتناول أمراً
go after|يسعى وراء
go against|يخالف
go ahead|يمضي قدماً
go along with|يوافق على، يساير
go back on|يتراجع عن وعد
go by|يمرّ (الوقت)
go down|ينخفض
go for|يختار، يسعى إلى
go into|يخوض في التفاصيل
go off|ينفجر، يرنّ، يفسد
go on|يستمر، يحدث
go out|يخرج، ينطفئ
go over|يراجع
go through|يمرّ بتجربة، يفحص
go through with|يُقدم على التنفيذ رغم الصعوبة
go under|يفلس، يغرق
go up|يرتفع
grow apart|يتباعد عاطفياً
grow out of|يتجاوز مع العمر
grow up|يكبر، ينشأ
hand down|يورّث
hand in|يسلّم
hand out|يوزّع
hand over|يسلّم، يتنازل عن
hang on|ينتظر، يتشبث
hang out|يقضي وقتاً مع
hang up|ينهي المكالمة، يعلّق
hold back|يكبح، يتردد
hold on|ينتظر، يتمسك
hold on to|يتمسك بـ
hold out|يصمد
hold up|يؤخّر، يصمد
iron out|يذلّل المشكلات
jot down|يدوّن سريعاً
jump at|يغتنم بحماس
keep away|يبتعد عن
keep off|يتجنب، يبتعد عن
keep on|يستمر في
keep to|يلتزم بـ
keep up|يحافظ على، يواكب
keep up with|يواكب، يجاري
kick off|يبدأ
lay off|يسرّح من العمل
lay out|يعرض بوضوح، ينسّق
lead to|يؤدي إلى
leave behind|يترك وراءه
leave out|يُغفل، يستثني
let down|يخذل
let go of|يتخلى عن، يفلت
let off|يعفو عن
let out|يُصدر صوتاً، يُخرج
live on|يعيش على
live up to|يرقى إلى مستوى
look after|يعتني بـ
look ahead|يفكر في المستقبل
look back on|يستعيد ذكرى
look down on|يحتقر
look for|يبحث عن
look forward to|يتطلع إلى
look into|يحقق في، يبحث
look out|ينتبه، يحذر
look over|يتفحص سريعاً
look through|يتصفح
look up|يبحث عن معلومة، يتحسن
look up to|يُكبر، يقتدي بـ
lose out|يخسر الفرصة
make for|يتجه نحو، يؤدي إلى
make of|يفهم، يكوّن رأياً عن
make out|يميّز بصعوبة، يفهم
make up|يختلق، يشكّل، يتصالح
make up for|يعوّض عن
miss out on|يفوّت فرصة
mix up|يخلط بين
move on|يمضي قدماً، ينتقل إلى
narrow down|يحصر الخيارات
opt for|يختار
opt out|يختار عدم المشاركة
pass away|يتوفى
pass by|يمرّ بـ
pass down|يورّث
pass on|ينقل إلى غيره
pass out|يُغمى عليه
pass up|يفوّت فرصة
pay back|يسدّد، ينتقم
pay off|يؤتي ثماره، يسدّد كاملاً
phase out|يوقف تدريجياً
pick on|يضايق، يستهدف
pick out|ينتقي، يميّز
pick up|يلتقط، يتعلم تلقائياً، يتحسن
play down|يقلل من أهمية
point out|يشير إلى، يلفت النظر إلى
pull off|ينجح في أمر صعب
pull out|ينسحب
pull through|يتعافى، ينجو
pull together|يتعاون، يتمالك نفسه
put across|يوصل فكرة
put aside|يدّخر، ينحّي جانباً
put away|يعيد الشيء إلى مكانه، يدّخر
put down|يضع، يدوّن، يقلل من شأن
put forward|يقترح، يطرح
put in|يبذل، يركّب
put off|يؤجل، ينفّر
put on|يرتدي، يزداد وزناً
put out|يطفئ، يُصدر
put through|يوصل بالهاتف، يعرّض لتجربة صعبة
put together|يجمّع، يُعدّ
put up|يشيّد، يعلّق، يستضيف
put up with|يتحمل، يصبر على
refer to|يشير إلى، يرجع إلى
rely on|يعتمد على
result in|يؤدي إلى
rule out|يستبعد
run away|يهرب
run down|ينتقد، يستنزف
run into|يصادف، يواجه
run out|ينفد
run out of|ينفد لديه
run over|يدهس، يراجع سريعاً
run through|يراجع سريعاً، يتخلل
scale back|يقلّص
see off|يودّع
see through|يكشف حقيقة، يُتمّ
see to|يتولى أمر
sell out|تنفد بضاعته
send out|يرسل، يوزّع
set about|يشرع في
set apart|يميّز عن
set aside|يخصّص، ينحّي جانباً
set back|يؤخّر، يعيق
set in|يحلّ ويستمر
set off|ينطلق، يفجّر، يُطلق
set out|ينطلق، يعتزم، يعرض
set up|يؤسس، يُعدّ
settle down|يستقر، يهدأ
settle for|يرضى بأقل من المطلوب
show off|يتباهى
show up|يحضر، يظهر
shut down|يغلق، يوقف التشغيل
sign up|يسجّل، يشترك
single out|يخصّ بالذكر أو المعاملة
sink in|يُستوعب تدريجياً
slow down|يبطئ، يتمهل
sort out|يحلّ، يرتّب
speak out|يجاهر برأيه
speak up|يرفع صوته، يعبّر عن رأيه
spell out|يوضّح بالتفصيل
stand by|يساند، يتأهب
stand for|يرمز إلى، يؤيد
stand in for|ينوب عن
stand out|يبرز، يتميز
stand up for|يدافع عن
stand up to|يتصدى لـ
start over|يبدأ من جديد
stay up|يسهر
stem from|ينبع من
step down|يتنحى
step in|يتدخل
step up|يكثّف، يبادر
stick out|يبرز
stick to|يلتزم بـ
stick up for|يدافع عن
sum up|يلخّص
switch off|يطفئ، يفقد التركيز
switch on|يشغّل
take aback|يفاجئ
take advantage of|يستغل، يستفيد من
take after|يشبه أحد والديه
take apart|يفكك
take away|يأخذ، يزيل
take back|يستعيد، يسحب كلامه
take care of|يعتني بـ، يتولى
take down|يدوّن، يفكك
take for granted|يعدّه أمراً مسلّماً به
take in|يستوعب، يؤوي، يخدع
take into account|يأخذ في الحسبان
take off|يقلع، يخلع، ينجح سريعاً
take on|يتولى، يوظّف، يواجه
take out|يُخرج، يحصل على قرض
take over|يتولى السيطرة، يستحوذ على
take part in|يشارك في
take place|يحدث، يُقام
take to|يألف، يبدأ عادة
take up|يبدأ هواية، يشغل حيزاً
talk into|يقنع بـ
talk out of|يثني عن
talk over|يناقش
tear down|يهدم
tell apart|يميّز بين
tell off|يوبّخ
think over|يفكر ملياً
think through|يفكر في كل جوانبه
throw away|يرمي، يهدر
throw out|يطرد، يرمي
throw up|يتقيأ
tie in with|يتوافق مع
top up|يعيد التعبئة، يشحن الرصيد
touch on|يتطرق إلى
track down|يعثر بعد بحث
trade off|يوازن بين أمرين
try on|يقيس لباساً
try out|يجرّب
turn around|يستدير، يقلب الوضع إلى الأفضل
turn away|يصدّ، يدير وجهه
turn back|يعود أدراجه
turn down|يرفض، يخفض الصوت
turn in|يسلّم، يخلد إلى النوم
turn into|يتحول إلى
turn off|يطفئ، ينفّر
turn on|يشغّل، ينقلب على
turn out|يتبيّن، يتضح
turn over|يقلب، يسلّم
turn to|يلجأ إلى
turn up|يظهر، يرفع الصوت
use up|يستنفد
wake up|يستيقظ، يوقظ
ward off|يدرأ، يصدّ
warm up|يسخّن، يتحمس
wash up|يغسل الأطباق
watch out|ينتبه، يحذر
wear off|يزول تدريجياً
wear out|يبلى، يُنهك
weigh up|يوازن بين الخيارات
wind up|ينتهي به المطاف، يصفّي
wipe out|يمحو، يقضي على
work on|يعمل على
work out|يحلّ، ينجح، يتمرن
work up|يثير، يطوّر
wrap up|يختم، ينهي
write down|يدوّن
write off|يشطب، يعدّه خاسراً`.split('\n').map(l => l.split('|')));
const IRREG = 'be is are am was were been being;bear bears bore borne bearing;blow blows blew blown blowing;break breaks broke broken breaking;bring brings brought bringing;build builds built building;burn burns burned burnt burning;catch catches caught catching;come comes came coming;cut cuts cutting;deal deals dealt dealing;do does did done doing;draw draws drew drawn drawing;dwell dwells dwelt dwelled dwelling;eat eats ate eaten eating;fall falls fell fallen falling;find finds found finding;get gets got gotten getting;give gives gave given giving;go goes went gone going;grow grows grew grown growing;hang hangs hung hanging;hold holds held holding;keep keeps kept keeping;lay lays laid laying;lead leads led leading;leave leaves left leaving;let lets letting;lose loses lost losing;make makes made making;pay pays paid paying;put puts putting;run runs ran running;see sees saw seen seeing;sell sells sold selling;send sends sent sending;set sets setting;show shows showed shown showing;shut shuts shutting;sink sinks sank sunk sinking;speak speaks spoke spoken speaking;spell spells spelled spelt spelling;stand stands stood standing;stick sticks stuck sticking;take takes took taken taking;tear tears tore torn tearing;tell tells told telling;think thinks thought thinking;throw throws threw thrown throwing;tie ties tied tying;die dies died dying;wake wakes woke woken waking;wear wears wore worn wearing;wind winds wound winding;write writes wrote written writing;refer refers referred referring;opt opts opted opting;drop drops dropped dropping;plan plans planned planning'.split(';').map(x => x.split(' '));
// Fixed expressions and idioms, matched as written.
const IDIOM = {
  'a piece of cake': 'سهل جداً',
  'beat around the bush': 'يلفّ ويدور ولا يدخل في صلب الموضوع',
  'raining cats and dogs': 'تمطر بغزارة',
  'rain cats and dogs': 'تمطر بغزارة',
  'once in a blue moon': 'نادراً جداً',
  'under the weather': 'متوعّك الصحة',
  'the tip of the iceberg': 'الجزء الظاهر من مشكلة أكبر',
  'break the ice': 'يكسر الحاجز بين الناس',
  'hit the nail on the head': 'يصيب كبد الحقيقة',
  'cost an arm and a leg': 'يكلّف ثمناً باهظاً',
  'on the same page': 'متفقون على الفهم نفسه',
  'the last straw': 'القشة التي قصمت ظهر البعير',
  'bite the bullet': 'يتحمّل أمراً صعباً لا بد منه',
  'a blessing in disguise': 'نعمة في ثوب محنة',
  'let the cat out of the bag': 'يفشي السر',
  'miss the boat': 'يفوّت الفرصة',
  'call it a day': 'ينهي العمل لهذا اليوم',
  'get out of hand': 'يخرج عن السيطرة',
  'out of the blue': 'فجأة دون مقدمات',
  'in the long run': 'على المدى البعيد',
  'in the short run': 'على المدى القصير',
  'at the end of the day': 'في نهاية المطاف',
  'so far': 'حتى الآن',
  'by far': 'بفارق كبير',
  'as far as': 'بقدر ما، حتى',
  'as long as': 'ما دام، بشرط أن',
  'as soon as': 'بمجرد أن',
  'as well as': 'بالإضافة إلى',
  'as well': 'أيضاً',
  'as if': 'كأنّ',
  'as though': 'كأنّ',
  'as a result': 'نتيجة لذلك',
  'as a result of': 'نتيجةً لـ',
  'as opposed to': 'بخلاف',
  'in spite of': 'على الرغم من',
  'in terms of': 'من حيث',
  'in addition to': 'بالإضافة إلى',
  'in addition': 'إضافة إلى ذلك',
  'in fact': 'في الواقع',
  'in general': 'بشكل عام',
  'in particular': 'على وجه الخصوص',
  'in order to': 'لكي، من أجل أن',
  'in case': 'تحسّباً لـ، في حال',
  'in case of': 'في حالة',
  'in contrast': 'على النقيض من ذلك',
  'in favour of': 'مؤيد لـ',
  'in favor of': 'مؤيد لـ',
  'in charge of': 'مسؤول عن',
  'in the meantime': 'في هذه الأثناء',
  'in turn': 'بدوره',
  'in vain': 'عبثاً',
  'in advance': 'مسبقاً',
  'on the other hand': 'من ناحية أخرى',
  'on the one hand': 'من ناحية',
  'on the contrary': 'بل على العكس',
  'on purpose': 'عن قصد',
  'on behalf of': 'نيابةً عن',
  'on average': 'في المتوسط',
  'on the verge of': 'على وشك',
  'at least': 'على الأقل',
  'at most': 'على الأكثر',
  'at once': 'فوراً، في آن واحد',
  'at all': 'على الإطلاق',
  'at first': 'في البداية',
  'at first glance': 'للوهلة الأولى',
  'at risk': 'في خطر',
  'at stake': 'على المحك',
  'at the expense of': 'على حساب',
  'by no means': 'ليس بأي حال',
  'by means of': 'بواسطة',
  'by accident': 'مصادفةً',
  'by and large': 'بوجه عام',
  'by the way': 'بالمناسبة',
  'due to': 'بسبب',
  'owing to': 'بسبب',
  'prior to': 'قبل',
  'regardless of': 'بغض النظر عن',
  'rather than': 'بدلاً من',
  'instead of': 'بدلاً من',
  'other than': 'باستثناء، غير',
  'more or less': 'تقريباً',
  'no longer': 'لم يعد',
  'no matter': 'بغض النظر عن',
  'no wonder': 'لا عجب',
  'even if': 'حتى لو',
  'even though': 'على الرغم من أنّ',
  'even so': 'ومع ذلك',
  'if only': 'ليت',
  'only if': 'فقط إذا',
  'now that': 'بما أنّ',
  'so that': 'لكي',
  'such as': 'مثل',
  'sort of': 'نوعاً ما',
  'kind of': 'نوعاً ما',
  'for instance': 'على سبيل المثال',
  'for example': 'على سبيل المثال',
  'for good': 'نهائياً، إلى الأبد',
  'for the sake of': 'من أجل',
  'for granted': 'أمراً مسلّماً به',
  'from scratch': 'من الصفر',
  'out of order': 'معطّل',
  'out of date': 'قديم، منتهي الصلاحية',
  'up to date': 'محدَّث',
  'up to': 'حتى، بقدر ما يصل إلى',
  'with regard to': 'فيما يتعلق بـ',
  'with respect to': 'فيما يتعلق بـ',
  'when it comes to': 'حين يتعلق الأمر بـ',
  'all of a sudden': 'فجأة',
  'all in all': 'إجمالاً',
  'all along': 'طوال الوقت',
  'first of all': 'أولاً وقبل كل شيء',
  'above all': 'والأهم من ذلك',
  'after all': 'ففي النهاية، على كل حال',
  'again and again': 'مراراً وتكراراً',
  'back and forth': 'ذهاباً وإياباً',
  'side by side': 'جنباً إلى جنب',
  'step by step': 'خطوة خطوة',
  'sooner or later': 'عاجلاً أم آجلاً',
  'the more': 'كلما',
  'used to': 'كان يفعل ذلك في الماضي (وبعد be: معتاد على)',
  'would rather': 'يفضّل أن',
  'had better': 'من الأفضل أن',
  'be about to': 'على وشك أن',
  'is supposed to': 'من المفترض أن',
  'are supposed to': 'من المفترض أن',
  'was supposed to': 'كان من المفترض أن',
  'were supposed to': 'كان من المفترض أن',
  'make sense': 'يكون منطقياً',
  'makes sense': 'يكون منطقياً',
  'made sense': 'كان منطقياً',
  'play a role': 'يؤدي دوراً',
  'plays a role': 'يؤدي دوراً',
  'take place': 'يحدث',
  'takes place': 'يحدث',
  'took place': 'حدث',
  'taken place': 'حدث',
  'pay attention to': 'ينتبه إلى',
  'pay attention': 'ينتبه',
  'keep in mind': 'يضع في اعتباره',
  'bear in mind': 'يضع في اعتباره',
  'be aware of': 'مدرك لـ',
  'due diligence': 'العناية الواجبة',
  'rule of thumb': 'قاعدة عملية تقريبية',
  'trial and error': 'التجربة والخطأ',
  'pros and cons': 'الإيجابيات والسلبيات',
  'wear and tear': 'البِلى بالاستعمال',
  'state of the art': 'أحدث ما توصّل إليه العلم',
  'common sense': 'الفطرة السليمة، المنطق السليم'
};
// Linking words: a fixed meaning is more reliable than one cut out of a sentence.
const LINKS = {
  'nevertheless': 'ومع ذلك',
  'nonetheless': 'ومع ذلك',
  'however': 'ومع ذلك، لكن',
  'therefore': 'لذلك',
  'thus': 'وهكذا، لذلك',
  'hence': 'ومن ثمّ',
  'consequently': 'وبالتالي',
  'moreover': 'علاوة على ذلك',
  'furthermore': 'علاوة على ذلك',
  'besides': 'إضافة إلى ذلك',
  'meanwhile': 'في هذه الأثناء',
  'otherwise': 'وإلا، خلاف ذلك',
  'although': 'على الرغم من أنّ',
  'though': 'مع أنّ، لكن',
  'whereas': 'في حين أنّ',
  'while': 'بينما، أثناء',
  'unless': 'ما لم',
  'whether': 'ما إذا كان',
  'despite': 'على الرغم من',
  'indeed': 'بالفعل',
  'instead': 'بدلاً من ذلك',
  'likewise': 'وبالمثل',
  'similarly': 'وبالمثل',
  'somehow': 'بطريقة ما',
  'somewhat': 'إلى حد ما',
  'rather': 'إلى حد ما، بل',
  'yet': 'حتى الآن، ومع ذلك',
  'still': 'لا يزال، ومع ذلك',
  'albeit': 'وإن كان',
  'whenever': 'كلما',
  'wherever': 'أينما',
  'whatever': 'مهما، أي شيء',
  'whichever': 'أيّاً كان',
  'whoever': 'أيّاً كان مَن',
  'thereby': 'وبذلك',
  'notwithstanding': 'على الرغم من'
};

/* Expressions to learn. v: phrase|meaning|s (object may stand in the middle), n (never), i (no object)|example|translation */
const EXPR_V = `carry out|ينفّذ، يُجري|s|The team carried out a survey last week.|أجرى الفريق استطلاعاً الأسبوع الماضي.
put off|يؤجّل|s|Stop putting off the difficult tasks.|توقّف عن تأجيل المهام الصعبة.
look into|يبحث في، يحقّق في|n|We will look into the problem today.|سنبحث في المشكلة اليوم.
come up with|يبتكر، يتوصّل إلى|n|She came up with a clever solution.|توصّلت إلى حل ذكي.
turn down|يرفض (عرضاً)|s|He turned down the job offer.|رفض عرض العمل.
set up|يؤسّس، يُعدّ|s|They set up a small company in 2020.|أسّسوا شركة صغيرة عام 2020.
bring up|يطرح (موضوعاً)|s|Nobody wanted to bring up the subject of money.|لم يرغب أحد في طرح موضوع المال.
break down|يتعطّل|i|Our car broke down on the way home.|تعطّلت سيارتنا في طريق العودة إلى البيت.
call off|يلغي|s|They called off the match because of the rain.|ألغوا المباراة بسبب المطر.
figure out|يفهم، يكتشف الحل|s|I cannot figure out how this works.|لا أستطيع أن أفهم كيف يعمل هذا.
find out|يكتشف، يعرف|s|We found out the truth much later.|عرفنا الحقيقة بعد وقت طويل.
get along with|ينسجم مع|n|She gets along with all her colleagues.|تنسجم مع جميع زملائها.
get over|يتجاوز، يتعافى من|n|It took him weeks to get over the flu.|استغرق أسابيع حتى تعافى من الإنفلونزا.
give up|يتخلّى عن، يُقلع عن|s|My uncle gave up smoking last year.|أقلع عمي عن التدخين العام الماضي.
go over|يراجع|n|Let us go over the main points again.|لنراجع النقاط الرئيسية مرة أخرى.
keep up with|يواكب|n|It is hard to keep up with new technology.|من الصعب مواكبة التقنيات الجديدة.
look forward to|يتطلّع إلى|n|I look forward to meeting you.|أتطلّع إلى لقائك.
look up|يبحث عن معلومة|s|I looked up the word in a dictionary.|بحثت عن الكلمة في القاموس.
look up to|يحترم ويقتدي بـ|n|Many students look up to their teachers.|يقتدي كثير من الطلاب بمعلميهم.
make up|يختلق|s|He made up an excuse for being late.|اختلق عذراً لتأخره.
make up for|يعوّض عن|n|Hard work can make up for a lack of experience.|يمكن للعمل الجاد أن يعوّض عن نقص الخبرة.
point out|يلفت النظر إلى|s|She pointed out two mistakes in the report.|لفتت النظر إلى خطأين في التقرير.
put up with|يتحمّل، يصبر على|n|I cannot put up with this noise.|لا أستطيع تحمّل هذه الضوضاء.
rule out|يستبعد|s|The doctors ruled out an infection.|استبعد الأطباء وجود عدوى.
run into|يصادف|n|I ran into an old friend at the station.|صادفت صديقاً قديماً في المحطة.
run out of|ينفد منه|n|We ran out of time before the last question.|نفد وقتنا قبل السؤال الأخير.
sort out|يحلّ، يرتّب|s|We need to sort out this problem quickly.|علينا أن نحلّ هذه المشكلة بسرعة.
take on|يتولّى (مسؤولية)|s|She took on more responsibility this year.|تولّت مسؤولية أكبر هذا العام.
take over|يتسلّم الإدارة|s|A new manager will take over the department.|سيتسلّم مدير جديد إدارة القسم.
take up|يبدأ ممارسة (هواية)|s|He took up photography after he retired.|بدأ ممارسة التصوير بعد تقاعده.
turn up|يحضر، يصل|i|Only ten people turned up for the lecture.|لم يحضر المحاضرة سوى عشرة أشخاص.
turn out|يتبيّن|i|The exam turned out to be easy.|تبيّن أن الامتحان سهل.
work out|يحسب، يتوصّل إلى|s|We need to work out the total cost.|علينا أن نحسب التكلفة الإجمالية.
back up|يحفظ نسخة احتياطية|s|Back up your files before the update.|احفظ نسخة احتياطية من ملفاتك قبل التحديث.
bring about|يُحدث، يتسبّب في|s|The internet brought about major changes in education.|أحدث الإنترنت تغييرات كبيرة في التعليم.
build up|يبني تدريجياً|s|Reading builds up your vocabulary over time.|تبني القراءة مفرداتك تدريجياً مع الوقت.
catch up with|يلحق بـ|n|Start now, and I will catch up with you later.|ابدأ الآن، وسألحق بك لاحقاً.
check out|يتفقّد، يلقي نظرة على|s|Check out the new library near the park.|ألقِ نظرة على المكتبة الجديدة قرب الحديقة.
come across|يصادف، يعثر على|n|I came across an interesting article yesterday.|صادفت مقالاً شيّقاً أمس.
cut down on|يقلّل من|n|You should cut down on sugar.|عليك أن تقلّل من السكر.
deal with|يتعامل مع|n|Good leaders deal with conflict calmly.|يتعامل القادة الجيدون مع الخلاف بهدوء.
do without|يستغني عن|n|I cannot do without my morning coffee.|لا أستطيع الاستغناء عن قهوتي الصباحية.
drop out of|ينسحب من (الدراسة)|n|He dropped out of college in his first year.|انسحب من الكلية في سنته الأولى.
end up|ينتهي به الأمر|i|We got lost and ended up in a small village.|ضللنا الطريق وانتهى بنا الأمر في قرية صغيرة.
fall behind|يتأخّر عن غيره|i|If you miss classes, you will fall behind.|إن تغيّبت عن الدروس فستتأخّر عن غيرك.
fill in|يملأ (نموذجاً)|s|Please fill in the form and sign it.|يرجى ملء النموذج وتوقيعه.
follow up on|يتابع (أمراً)|n|I am writing to follow up on our meeting.|أكتب إليك لمتابعة ما جرى في اجتماعنا.
go through|يمرّ بـ (تجربة صعبة)|n|The company went through a difficult year.|مرّت الشركة بعام صعب.
hand in|يسلّم (واجباً)|s|Hand in your essays by Thursday.|سلّموا مقالاتكم قبل نهاية يوم الخميس.
hold back|يكبح، يعيق|s|Fear of failure holds many people back.|يعيق الخوف من الفشل كثيراً من الناس.
lay off|يسرّح من العمل|s|The factory laid off fifty workers.|سرّح المصنع خمسين عاملاً.
leave out|يُغفل، يحذف|s|You left out an important detail.|أغفلت تفصيلاً مهماً.
let down|يخذل|s|I promised to help, and I will not let you down.|وعدت بالمساعدة، ولن أخذلك.
live up to|يرقى إلى مستوى|n|The film did not live up to my expectations.|لم يرقَ الفيلم إلى مستوى توقعاتي.
narrow down|يحصر (الخيارات)|s|We narrowed down the list to three names.|حصرنا القائمة في ثلاثة أسماء.
phase out|يوقف تدريجياً|s|The city will phase out old buses.|ستوقف المدينة استخدام الحافلات القديمة تدريجياً.
pick up|يلتقط، يكتسب (مهارة)|s|Children pick up languages quickly.|يكتسب الأطفال اللغات بسرعة.
roll out|يطلق على مراحل|s|The bank rolled out a new app in May.|أطلق البنك تطبيقاً جديداً على مراحل في مايو.
scale up|يوسّع نطاق|s|They plan to scale up production next year.|يخططون لتوسيع نطاق الإنتاج العام المقبل.
settle down|يستقرّ|i|After years of travel, he settled down in Amman.|بعد سنوات من السفر، استقرّ في عمّان.
speak up|يتكلّم بصراحة، يرفع صوته|i|Speak up if you disagree with the plan.|تكلّم بصراحة إن كنت لا توافق على الخطة.
stand for|يرمز إلى|n|What do these letters stand for?|إلامَ ترمز هذه الحروف؟
stand out|يبرز، يتميّز|i|Her work stands out from the rest.|يتميّز عملها عن غيره.
step down|يتنحّى|i|The director stepped down after ten years.|تنحّى المدير بعد عشر سنوات.
think over|يفكّر ملياً في|s|Take a day to think it over.|خذ يوماً لتفكّر في الأمر ملياً.
wrap up|يُنهي، يختتم|s|Let us wrap up the meeting by noon.|لنُنهِ الاجتماع قبل الظهر.`;
/* i: phrase|meaning|note|example|translation */
const EXPR_I = `break the ice|يكسر حاجز الصمت|حرفياً: يكسر الجليد. يقال عند بدء حديث بين أناس لا يعرف بعضهم بعضاً.|He told a funny story to break the ice.|روى قصة طريفة ليكسر حاجز الصمت.
a piece of cake|أمر سهل جداً|حرفياً: قطعة كعك. تعبير غير رسمي.|The first exam was a piece of cake.|كان الامتحان الأول سهلاً جداً.
hit the nail on the head|يصيب كبد الحقيقة|حرفياً: يضرب المسمار على رأسه. يقال لمن وصف الأمر بدقة.|You hit the nail on the head with that remark.|أصبت كبد الحقيقة بتلك الملاحظة.
once in a blue moon|نادراً جداً|حرفياً: مرة في القمر الأزرق.|We eat out once in a blue moon.|نأكل خارج البيت نادراً جداً.
under the weather|متوعّك قليلاً|تعبير لطيف عن مرض خفيف.|I feel a bit under the weather today.|أشعر بتوعّك خفيف اليوم.
cost an arm and a leg|يكلّف ثروة|حرفياً: يكلّف ذراعاً وساقاً.|That watch must cost an arm and a leg.|لا بد أن تلك الساعة تكلّف ثروة.
bite the bullet|يُقدم على أمر صعب لا مفرّ منه|حرفياً: يعضّ الرصاصة.|I had to bite the bullet and tell him the truth.|كان عليّ أن أُقدم على الأمر الصعب وأخبره بالحقيقة.
burn the midnight oil|يسهر في العمل أو الدراسة|حرفياً: يحرق زيت منتصف الليل، من زمن مصابيح الزيت.|She had to burn the midnight oil before the exam.|اضطرت إلى السهر في الدراسة قبل الامتحان.
hit the books|يذاكر بجد|تعبير غير رسمي، أكثر شيوعاً في الإنجليزية الأمريكية.|It is time to hit the books.|حان وقت المذاكرة الجادة.
cut corners|يختصر على حساب الجودة|يقال لمن يوفّر الوقت أو المال بطريقة تُفسد النتيجة.|Never cut corners when safety is involved.|لا تختصر على حساب الجودة حين يتعلق الأمر بالسلامة.
get the ball rolling|يبدأ العمل|حرفياً: يجعل الكرة تتدحرج.|Let us get the ball rolling with a short introduction.|لنبدأ العمل بمقدمة قصيرة.
on the same page|متفقون في الفهم|شائع جداً في الاجتماعات.|Before we start, let us make sure we are on the same page.|قبل أن نبدأ، لنتأكد أننا متفقون في الفهم.
back to square one|العودة إلى نقطة الصفر|يقال بعد فشل محاولة.|The plan failed, so we are back to square one.|فشلت الخطة، فعدنا إلى نقطة الصفر.
the ball is in your court|القرار بيدك الآن|حرفياً: الكرة في ملعبك.|I made my offer, and now the ball is in your court.|قدّمت عرضي، والقرار بيدك الآن.
think outside the box|يفكّر بطريقة مبتكرة|حرفياً: يفكّر خارج الصندوق.|We need people who think outside the box.|نحتاج إلى أشخاص يفكّرون بطريقة مبتكرة.
go the extra mile|يبذل أكثر من المطلوب|حرفياً: يمشي الميل الإضافي.|Good teachers always go the extra mile.|المعلمون الجيدون يبذلون دائماً أكثر من المطلوب.
call it a day|يكتفي بهذا القدر من العمل|يقال عند إنهاء العمل.|We are all tired, so let us call it a day.|كلنا متعبون، فلنكتفِ بهذا القدر اليوم.
kill two birds with one stone|يصيب عصفورين بحجر واحد|يحقق هدفين بعمل واحد، وله مقابل مطابق في العربية.|Cycling to work lets me kill two birds with one stone.|يتيح لي الذهاب إلى العمل بالدراجة أن أصيب عصفورين بحجر واحد.
let the cat out of the bag|يفشي سراً دون قصد|حرفياً: يُخرج القطة من الكيس.|Do not let the cat out of the bag before the party.|لا تُفشِ السر قبل الحفلة.
spill the beans|يبوح بالسر|حرفياً: يسكب الفاصولياء. تعبير غير رسمي.|Come on, spill the beans!|هيا، بُح بالسر!
beat around the bush|يلفّ ويدور في الكلام|في الإنجليزية البريطانية: beat about the bush.|Please do not beat around the bush. What happened?|أرجوك لا تلفّ وتدور. ماذا حدث؟
bite off more than you can chew|يتحمّل فوق طاقته|حرفياً: يقضم أكثر مما يستطيع مضغه.|Do not bite off more than you can chew this term.|لا تتحمّل فوق طاقتك هذا الفصل.
a blessing in disguise|خير جاء في صورة شر|يقال لأمر بدا سيئاً ثم تبيّن نفعه.|Losing that job was a blessing in disguise.|كان فقدان تلك الوظيفة خيراً جاء في صورة شر.
by the skin of your teeth|بشقّ الأنفس|يقال لمن نجح أو نجا بفارق ضئيل جداً.|You passed the test by the skin of your teeth.|نجحت في الاختبار بشقّ الأنفس.
keep an eye on|يراقب، ينتبه إلى|حرفياً: يُبقي عيناً على الشيء.|Could you keep an eye on my bag?|هل يمكنك أن تنتبه إلى حقيبتي؟
get out of hand|يخرج عن السيطرة|يقال عن موقف أو مشكلة.|We must act before things get out of hand.|علينا أن نتصرف قبل أن تخرج الأمور عن السيطرة.
in hot water|في ورطة|غالباً بسبب خطأ ارتكبه الشخص.|He is in hot water for missing the deadline.|هو في ورطة لأنه لم يلتزم بالموعد النهائي.
cut to the chase|يدخل في صلب الموضوع|تعبير غير رسمي أصله من السينما.|Let me cut to the chase: we need more money.|دعني أدخل في صلب الموضوع: نحتاج إلى مال أكثر.
hang in there|اصمد، لا تستسلم|يقال لتشجيع من يمر بوقت صعب.|Hang in there, the exams are almost over.|اصمد، فقد أوشكت الامتحانات على الانتهاء.
miss the boat|يفوّت الفرصة|حرفياً: يفوته القارب.|Apply today or you will miss the boat.|قدّم طلبك اليوم وإلا فاتتك الفرصة.
on thin ice|في وضع خطر|حرفياً: على جليد رقيق.|After two warnings, he is on thin ice.|بعد إنذارين، أصبح في وضع خطر.
pull your leg|يمازحك|حرفياً: يشدّ ساقك. ويتغير الضمير: pull my leg.|Relax, he likes to pull your leg.|لا تقلق، فهو يحب أن يمازحك.
play it by ear|يتصرف حسب الظروف|أصله العزف سماعاً دون نوتة.|We have no fixed plan, so let us play it by ear.|ليس لدينا خطة ثابتة، فلنتصرف حسب الظروف.
rule of thumb|قاعدة تقريبية|قاعدة عملية من التجربة، وليست دقيقة.|As a rule of thumb, drink water before you feel thirsty.|كقاعدة تقريبية، اشرب الماء قبل أن تشعر بالعطش.
see eye to eye|يتفق في الرأي|يأتي كثيراً منفياً، ومعه حرف الجر with.|My brother and I rarely see eye to eye on politics.|نادراً ما نتفق أنا وأخي في السياسة.
sit on the fence|يقف على الحياد|حرفياً: يجلس على السياج. فيه لوم على التردد.|You cannot sit on the fence forever.|لا يمكنك أن تقف على الحياد إلى الأبد.
with a grain of salt|بشيء من الشك|في الإنجليزية البريطانية: with a pinch of salt. ويأتي مع take.|Take online reviews with a grain of salt.|خذ التقييمات على الإنترنت بشيء من الشك.
the last straw|القشة التي قصمت ظهر البعير|آخر إزعاج يُفقد المرء صبره.|His rude reply was the last straw.|كان رده الوقح القشة التي قصمت ظهر البعير.
the tip of the iceberg|جزء صغير ظاهر من مشكلة كبيرة|حرفياً: قمة جبل الجليد.|These complaints are only the tip of the iceberg.|هذه الشكاوى ليست إلا جزءاً صغيراً من مشكلة كبيرة.
turn a blind eye|يتغاضى، يغضّ الطرف|يأتي بعده to.|We cannot turn a blind eye to cheating.|لا يمكننا أن نغضّ الطرف عن الغش.
up in the air|لم يُحسم بعد|يقال عن الخطط والقرارات.|Our travel plans are still up in the air.|لم تُحسم خطط سفرنا بعد.
weather the storm|يتجاوز الأزمة|حرفياً: يصمد أمام العاصفة.|Small shops struggled to weather the storm.|كافحت المتاجر الصغيرة لتجاوز الأزمة.
a drop in the ocean|قطرة في بحر|مقدار ضئيل جداً مقارنة بالحاجة.|Our donation is a drop in the ocean, but it helps.|تبرعنا قطرة في بحر، لكنه يساعد.
learn the ropes|يتعلم أصول العمل|يقال عن الموظف الجديد. أصله من عمل البحّارة.|It takes a month to learn the ropes.|يستغرق تعلم أصول العمل شهراً.
out of the blue|فجأة ودون توقع|حرفياً: من السماء الزرقاء.|She called me out of the blue last night.|اتصلت بي فجأة ليلة أمس.
raise the bar|يرفع مستوى التوقعات|أصله من رياضة القفز العالي.|This design will raise the bar for everyone.|سيرفع هذا التصميم مستوى التوقعات من الجميع.
ring a bell|يبدو مألوفاً|يقال عن اسم تظن أنك سمعته من قبل.|Does the name Sami ring a bell?|هل يبدو لك اسم سامي مألوفاً؟
touch base|يتواصل سريعاً|شائع في رسائل العمل، ويأتي بعده with.|Let us touch base next week.|لنتواصل سريعاً الأسبوع المقبل.
the elephant in the room|مشكلة واضحة يتجاهلها الجميع|حرفياً: الفيل الذي في الغرفة.|Money was the elephant in the room.|كان المال المشكلة الواضحة التي تجاهلها الجميع.
a double-edged sword|سلاح ذو حدين|له نفع وضرر معاً. مفيد في مقالات IELTS.|Social media is a double-edged sword.|وسائل التواصل الاجتماعي سلاح ذو حدين.
in the long run|على المدى البعيد|تعبير محايد يصلح للكتابة الرسمية.|Healthy habits save money in the long run.|توفّر العادات الصحية المال على المدى البعيد.
food for thought|فكرة تستحق التأمل|تعبير محايد يصلح للنقاش والكتابة.|Your talk gave us food for thought.|قدّم لنا حديثك فكرة تستحق التأمل.
a steep learning curve|بداية تعلّم صعبة|يقال عن مهارة أو عمل يحتاج إلى تعلم الكثير بسرعة.|The new job comes with a steep learning curve.|في الوظيفة الجديدة بداية تعلّم صعبة.
jump on the bandwagon|يركب الموجة|ينضم إلى أمر لأنه رائج.|Many companies jump on the bandwagon without a plan.|تركب شركات كثيرة الموجة دون خطة.
read between the lines|يقرأ ما بين السطور|يفهم المعنى غير المصرّح به.|If you read between the lines, he is not happy.|إن قرأت ما بين السطور، فستجد أنه غير سعيد.`;
/* p: proverb|meaning|Arabic counterpart (may be empty)|example|translation */
const EXPR_P = `Actions speak louder than words|العبرة بالأفعال لا بالكلام|الأفعال أبلغ من الأقوال|He promises a lot, but actions speak louder than words.|يعد بالكثير، لكن الأفعال أبلغ من الأقوال.
Better late than never|التأخر أفضل من عدم الفعل|أن تأتي متأخراً خير من ألا تأتي أبداً|You finally replied! Better late than never.|رددت أخيراً! أن تأتي متأخراً خير من ألا تأتي أبداً.
Practice makes perfect|التكرار طريق الإتقان||Keep speaking every day, because practice makes perfect.|واصل التحدث كل يوم، فالتكرار طريق الإتقان.
The early bird catches the worm|من يبكّر يسبق إلى الفرصة|البركة في البكور|I start work at six. The early bird catches the worm.|أبدأ العمل في السادسة، فمن يبكّر يسبق إلى الفرصة.
Don't judge a book by its cover|لا تحكم على الشيء من مظهره||The shop looks old, but don't judge a book by its cover.|يبدو المتجر قديماً، لكن لا تحكم على الشيء من مظهره.
A bird in the hand is worth two in the bush|المضمون القليل خير من الكثير المأمول|عصفور في اليد خير من عشرة على الشجرة|Take the job you have. A bird in the hand is worth two in the bush.|اقبل الوظيفة المتاحة، فعصفور في اليد خير من عشرة على الشجرة.
Birds of a feather flock together|يميل المتشابهون إلى بعضهم|الطيور على أشكالها تقع|All his friends love chess. Birds of a feather flock together.|كل أصدقائه يحبون الشطرنج، فالطيور على أشكالها تقع.
When in Rome, do as the Romans do|اتبع عادات المكان الذي تزوره||I took off my shoes. When in Rome, do as the Romans do.|خلعت حذائي، فعلى المرء أن يتبع عادات المكان الذي يزوره.
There is no smoke without fire|للإشاعة أصل في الغالب|لا دخان بلا نار|People say he will resign, and there is no smoke without fire.|يقول الناس إنه سيستقيل، ولا دخان بلا نار.
Don't count your chickens before they hatch|لا تبنِ على نتيجة لم تتحقق بعد||Wait for the contract. Don't count your chickens before they hatch.|انتظر العقد، ولا تبنِ على نتيجة لم تتحقق بعد.
Don't put all your eggs in one basket|لا تعتمد على خيار واحد|لا تضع البيض كله في سلة واحدة|Apply to several universities. Don't put all your eggs in one basket.|قدّم إلى عدة جامعات، ولا تضع البيض كله في سلة واحدة.
Rome wasn't built in a day|الإنجاز الكبير يحتاج إلى وقت||Be patient with your English. Rome wasn't built in a day.|اصبر على تعلم الإنجليزية، فالإنجاز الكبير يحتاج إلى وقت.
Strike while the iron is hot|اغتنم الفرصة في وقتها|اطرق الحديد وهو ساخن|They liked your idea, so strike while the iron is hot.|أعجبتهم فكرتك، فاطرق الحديد وهو ساخن.
Necessity is the mother of invention|الحاجة تدفع إلى الابتكار|الحاجة أم الاختراع|We built it from old parts. Necessity is the mother of invention.|صنعناه من قطع قديمة، فالحاجة أم الاختراع.
Too many cooks spoil the broth|كثرة المتدخلين تفسد العمل|كثرة الطباخين تفسد الطبخة|Let one person lead. Too many cooks spoil the broth.|ليتولَّ شخص واحد القيادة، فكثرة الطباخين تفسد الطبخة.
Look before you leap|فكّر في العواقب قبل أن تُقدم||Read the contract first. Look before you leap.|اقرأ العقد أولاً، وفكّر في العواقب قبل أن تُقدم.
Honesty is the best policy|الصدق أفضل نهج|الصدق منجاة|I told her everything, because honesty is the best policy.|أخبرتها بكل شيء، لأن الصدق منجاة.
All that glitters is not gold|المظهر البرّاق قد يخدع|ليس كل ما يلمع ذهباً|The offer looks great, but all that glitters is not gold.|يبدو العرض رائعاً، لكن ليس كل ما يلمع ذهباً.
Every cloud has a silver lining|في كل محنة جانب حسن|رُبّ ضارّة نافعة|I missed the bus but met Omar. Every cloud has a silver lining.|فاتتني الحافلة لكني التقيت عمر، ورُبّ ضارّة نافعة.
The pen is mightier than the sword|الكلمة أقوى من القوة||His articles changed the law. The pen is mightier than the sword.|غيّرت مقالاته القانون، فالكلمة أقوى من القوة.
Slow and steady wins the race|الثبات يغلب السرعة||Read ten pages a day. Slow and steady wins the race.|اقرأ عشر صفحات في اليوم، فالثبات يغلب السرعة.
Out of sight, out of mind|البعيد يُنسى|بعيد عن العين، بعيد عن القلب|He never calls since he moved. Out of sight, out of mind.|لم يتصل منذ انتقاله. بعيد عن العين، بعيد عن القلب.
Absence makes the heart grow fonder|البعد يزيد الشوق||We talk more now that he is abroad. Absence makes the heart grow fonder.|نتحدث أكثر منذ سافر، فالبعد يزيد الشوق.
No pain, no gain|لا مكسب بلا تعب||Training is hard, but no pain, no gain.|التدريب شاق، لكن لا مكسب بلا تعب.
You reap what you sow|تنال نتيجة عملك|كما تزرع تحصد|She studied all year and came first. You reap what you sow.|درست طوال العام فجاءت الأولى. كما تزرع تحصد.
Prevention is better than cure|تجنّب المشكلة أسهل من حلّها|الوقاية خير من العلاج|Check the car before the trip. Prevention is better than cure.|افحص السيارة قبل الرحلة، فالوقاية خير من العلاج.
Once bitten, twice shy|من تأذّى مرة صار أشد حذراً|من لدغته الحية يخاف من الحبل|I will not lend him money again. Once bitten, twice shy.|لن أقرضه المال ثانية. من لدغته الحية يخاف من الحبل.
Easy come, easy go|ما يأتي بسهولة يذهب بسهولة||He won a prize and spent it in a week. Easy come, easy go.|فاز بجائزة وأنفقها في أسبوع. ما يأتي بسهولة يذهب بسهولة.
It takes two to tango|المسؤولية مشتركة بين الطرفين||Do not blame only her for the argument. It takes two to tango.|لا تلُمها وحدها على الشجار، فالمسؤولية مشتركة بين الطرفين.
Two heads are better than one|رأي اثنين أفضل من رأي واحد||Let us solve it together. Two heads are better than one.|لنحلّها معاً، فرأي اثنين أفضل من رأي واحد.
Many hands make light work|التعاون يخفّف العمل||We cleaned the hall in an hour. Many hands make light work.|نظفنا القاعة في ساعة، فالتعاون يخفّف العمل.
Don't cry over spilt milk|لا تندم على ما لا يمكن إصلاحه|ما فات مات|The phone is broken, so don't cry over spilt milk.|انكسر الهاتف، فلا تندم على ما لا يمكن إصلاحه.
A friend in need is a friend indeed|الصديق الحقيقي يظهر وقت الشدة|الصديق وقت الضيق|She stayed with me in hospital. A friend in need is a friend indeed.|بقيت معي في المستشفى، والصديق وقت الضيق.
When the cat's away, the mice will play|يتسيّب الناس إذا غاب الرقيب|إن غاب القط العب يا فار|The office is noisy today. When the cat's away, the mice will play.|المكتب صاخب اليوم. إن غاب القط العب يا فار.
Don't bite the hand that feeds you|لا تُسئ إلى من يُحسن إليك||Do not insult your sponsor. Don't bite the hand that feeds you.|لا تُهن من يدعمك، ولا تُسئ إلى من يُحسن إليك.
Beggars can't be choosers|المحتاج لا يشترط||The free room is small, but beggars can't be choosers.|الغرفة المجانية صغيرة، لكن المحتاج لا يشترط.
If it ain't broke, don't fix it|لا تغيّر ما يعمل جيداً||Keep the old system. If it ain't broke, don't fix it.|أبقِ على النظام القديم، ولا تغيّر ما يعمل جيداً.
The grass is always greener on the other side|يبدو حال غيرك أفضل دائماً||He envies my job, but the grass is always greener on the other side.|يحسدني على وظيفتي، لكن حال غيرك يبدو أفضل دائماً.
Curiosity killed the cat|الفضول الزائد قد يؤذي صاحبه|من تدخّل فيما لا يعنيه لقي ما لا يرضيه|Do not open that letter. Curiosity killed the cat.|لا تفتح تلك الرسالة، فالفضول الزائد قد يؤذي صاحبه.
Where there's a will, there's a way|الإرادة تصنع الطريق||She learned to code at sixty. Where there's a will, there's a way.|تعلمت البرمجة في الستين، فالإرادة تصنع الطريق.
You can't teach an old dog new tricks|يصعب تغيير العادات القديمة|من شبّ على شيء شاب عليه|Grandpa refuses to use a smartphone. You can't teach an old dog new tricks.|يرفض جدي استخدام الهاتف الذكي. من شبّ على شيء شاب عليه.
Don't look a gift horse in the mouth|لا تعِب الهدية||The laptop is old, but don't look a gift horse in the mouth.|الحاسوب قديم، لكن لا تعِب الهدية.
Better safe than sorry|الحذر خير من الندم||Take an umbrella. Better safe than sorry.|خذ مظلة، فالحذر خير من الندم.
Haste makes waste|العجلة تفسد العمل|في العجلة الندامة|Check your answers slowly. Haste makes waste.|راجع إجاباتك بتمهّل، ففي العجلة الندامة.
Knowledge is power|المعرفة قوة||Read the rules first, because knowledge is power.|اقرأ القواعد أولاً، لأن المعرفة قوة.
Time is money|الوقت ثمين كالمال|الوقت من ذهب|Let us start at once, because time is money.|لنبدأ حالاً، فالوقت من ذهب.`;
const EXPR = Object.entries({ v: EXPR_V, i: EXPR_I, p: EXPR_P }).flatMap(([k, s]) => s.split('\n').map(l => { const [w, m, n, c, ct] = l.split('|'); return { k, w, m, n, c, ct }; }));
EXPR.forEach(x => { if (x.k === 'i' && !Object.hasOwn(IDIOM, x.w)) IDIOM[x.w] = x.m; if (x.k === 'v') PHRASAL[x.w] ||= x.m; });
// C1 words in use: the translated sentence, two usual partners {right/wrong/wrong} with their meaning, and the word family (n, v, adj, adv, opp).
const COL_ = `acknowledge|قلّما يعترف القادة بأخطائهم علناً.|acknowledge {receipt/reception/receiving} of an email=يؤكد استلام بريد|be {widely/heavily/strongly} acknowledged as an expert=يُعترف به خبيراً على نطاق واسع|acknowledgement/acknowledgment,n,إقرار أو اعتراف
adverse|أُلغيت الرحلة بسبب سوء الأحوال الجوية.|have an adverse {effect/affect/result} on health=يؤثر سلباً في الصحة|adverse weather {conditions/situations/statuses}=أحوال جوية سيئة|adversity,n,محنة أو شدّة;adversely,adv,سلباً
advocate|يدعو كثير من الأطباء إلى المشي بانتظام.|advocate {for/to/at} change=يناصر التغيير|a strong advocate {of/to/from} reform=مناصر قوي للإصلاح|advocacy,n,مناصرة
allocate|يجب أن نخصّص وقتاً أطول للاختبار.|allocate {resources/sources/recourses} fairly=يوزّع الموارد بعدل|allocate money {to/at/from} a project=يخصّص مالاً لمشروع|allocation,n,تخصيص
ambiguous|في العقد جملة غامضة.|an ambiguous {statement/state/station}=تصريح غامض|{deliberately/strongly/highly} ambiguous=غامض عن قصد|ambiguity,n,غموض;unambiguous,opp,واضح لا لبس فيه
ample|ثمة أدلة وافرة تدعم هذا القول.|have ample {time/hour/minute}=لديه متّسع من الوقت|ample {evidence/evidences/evident}=أدلة وافرة|amply,adv,على نحو وافٍ
anticipate|لم نتوقع هذا العدد من الأسئلة.|{eagerly/heavily/hardly} anticipated=منتظَر بشوق|anticipate {problems/to problems/for problems}=يتوقع المشكلات ويستعد لها|anticipation,n,توقّع أو ترقّب
apprehensive|شعرت بالقلق من المقابلة.|apprehensive {about/from/with} the exam=قلق من الامتحان|feel {slightly/lightly/thinly} apprehensive=يشعر بشيء من القلق|apprehension,n,توجّس
arbitrary|بدا الموعد النهائي اعتباطياً وغير عادل.|an arbitrary {decision/decisive/deciding}=قرار اعتباطي|{purely/strongly/deeply} arbitrary=اعتباطي تماماً|arbitrarily,adv,اعتباطاً
assertion|لم تدعم البيانات زعمه.|{make/do/say} an assertion=يطلق زعماً|{support/carry/hold up} an assertion with evidence=يدعم زعمه بالدليل|assert,v,يؤكد أو يجزم;assertive,adj,حازم واثق
bias|انتُقد الاستطلاع بسبب تحيّزه.|bias {against/from/versus} older workers=تحيّز ضد العمال الأكبر سناً|{show/do/say} bias=يُظهر تحيّزاً|biased,adj,متحيّز;unbiased,adj,محايد
bolster|تعزّز الأرقام الجديدة حجة الداعين إلى الإصلاح.|bolster {confidence/confident/confidential}=يعزّز الثقة|bolster a {claim/claimer/acclaim}=يدعم زعماً|
coherent|يقدّم مقالها حجة مترابطة.|a coherent {strategy/strategic/strategist}=استراتيجية متماسكة|{logically/strongly/heavily} coherent=متماسك منطقياً|coherence,n,ترابط أو تماسك;incoherent,opp,مفكّك غير مترابط
coincide|سيتزامن الاجتماع مع العطلة.|coincide {with/to/by} the holiday=يتزامن مع العطلة|{happen/make/get} to coincide=يصادف أن يتزامن|coincidence,n,مصادفة;coincidental,adj,عرضي من قبيل المصادفة
commence|سيبدأ العمل يوم الاثنين القادم.|commence legal {proceedings/proceeds/processings}=يباشر إجراءات قضائية|{due/owed/dated} to commence in May=مقرر أن يبدأ في أيار|commencement,n,بدء
compelling|قدّم سبباً مقنعاً للبقاء.|compelling {evidence/evident/evidently}=دليل مقنع|make a compelling {case/affair/thing} for change=يقدّم حجة مقنعة للتغيير|compel,v,يُجبر أو يُلزم
comply|يجب أن يلتزم جميع الموظفين بقواعد السلامة.|comply {with/to/by} the law=يمتثل للقانون|{fail/miss/lose} to comply=لا يمتثل|compliance,n,امتثال;compliant,adj,ممتثل
comprehensive|يقدّم الدليل عرضاً شاملاً.|a comprehensive {review/revise/revived} of the research=مراجعة شاملة للأبحاث|{fully/deeply/strictly} comprehensive=شامل تماماً|comprehensively,adv,على نحو شامل
concede|اضطر المدير إلى الإقرار بأن الخطة فشلت.|concede {defeat/defeated/loser}=يقرّ بالهزيمة|{reluctantly/hardly/lately} concede=يقرّ على مضض|concession,n,تنازل
consensus|لا إجماع على الطريقة الأفضل.|{reach/arrive/do} a consensus=يتوصّل إلى إجماع|a {broad/thick/tall} consensus on the issue=توافق واسع على المسألة|
constraint|كان الوقت هو القيد الرئيس على المشروع.|{financial/finance/financier} constraints=قيود مالية|{impose/do/press} constraints on spending=يفرض قيوداً على الإنفاق|constrain,v,يقيّد
contradict|يناقض التقريران أحدهما الآخر.|contradict {each other/with each other/to each other}=يناقض أحدهما الآخر|{directly/straightly/heavily} contradict=يناقض مباشرة|contradiction,n,تناقض;contradictory,adj,متناقض
controversial|ما زال القانون الجديد مثيراً للجدل.|a {highly/heavily/hardly} controversial decision=قرار مثير لجدل شديد|{prove/make/do} controversial=يتبيّن أنه مثير للجدل|controversy,n,جدل
convey|قد تنقل رسالة قصيرة دفئاً كثيراً.|convey {a message/with a message/about a message}=ينقل رسالة|convey information {to/at/for} the reader=ينقل المعلومة إلى القارئ|
credible|نحتاج إلى مصدر موثوق لهذا الرقم.|a credible {threat/threaten/threatening}=تهديد جدّي|a credible {source/resource/sauce} of information=مصدر معلومات موثوق|credibility,n,مصداقية
crucial|النوم حاسم للذاكرة.|{play/do/make} a crucial role=يؤدي دوراً حاسماً|{absolutely/very much/strongly} crucial=حاسم تماماً|crucially,adv,والأهم من ذلك
curb|تريد المدينة أن تحدّ من ضجيج المرور.|put a curb {on/in/to} spending=يضع حداً للإنفاق|curb {inflation/inflated/inflatable}=يكبح التضخم|
daunting|قد يبدو تعلّم لغة أمراً مهيباً في البداية.|{face/front/stand} a daunting task=يواجه مهمة مهيبة|seem daunting {at first/at begin/in first}=يبدو مخيفاً في البداية|daunt,v,يُرهب أو يثبّط;undaunted,adj,غير هيّاب
depict|تسعى الرواية إلى تصوير حياة القرية.|depict him {as/like/to be as} a hero=يصوّره بطلاً|{vividly/livingly/vivid} depict=يصوّر بحيوية|depiction,n,تصوير
deteriorate|بدأت صحته تتدهور الشتاء الماضي.|{rapidly/fastly/rapid} deteriorate=يتدهور سريعاً|deteriorate {into/at/on} violence=يتدهور إلى عنف|deterioration,n,تدهور
diminish|لم يخفّ الضجيج حتى منتصف الليل.|diminish {in/at/on} importance=تقلّ أهميته|diminishing {returns/turns/backs}=عوائد متناقصة|
discrepancy|وجد المدقق تفاوتاً في الحسابات.|a discrepancy {between/of from/inside} the two figures=تفاوت بين الرقمين|{explain/tell/speak} the discrepancy=يفسّر التفاوت|
disrupt|قد يعطّل إضرابٌ خدمات القطار.|{severely/hardly/thickly} disrupt=يعطّل بشدة|disrupt train {services/servings/servants}=يعطّل خدمات القطارات|disruption,n,تعطيل أو اضطراب;disruptive,adj,مُعطِّل مُربك
diverse|يجمع الفريق مهارات متنوعة.|a diverse {range/ranger/arrange} of topics=طيف متنوع من الموضوعات|{culturally/culture/cultured} diverse=متنوع ثقافياً|diversity,n,تنوّع;diversify,v,ينوّع
elaborate|هلّا توسّعت في شرح نقطتك الثانية؟|elaborate {on/to/in} a point=يفصّل في نقطة|{refuse/deny/reject} to elaborate=يرفض ذكر التفاصيل|elaboration,n,تفصيل أو توسّع
elusive|تبيّن أن الحل البسيط صعب المنال.|{remain/stay on/rest} elusive=يظل صعب المنال|an elusive {goal/goalie/aiming}=هدف بعيد المنال|elude,v,يفلت من أو يستعصي على
emerge|بدأت أنماط واضحة تظهر من البيانات.|emerge {from/of/off} the crisis=يخرج من الأزمة|emerge {as/like/to} a leader=يبرز قائداً|emergence,n,ظهور;emerging,adj,ناشئ صاعد
emphasise|يشدّد المعلمون على قيمة التدريب.|emphasise {the need/on the need/about the need} for change=يشدّد على الحاجة إلى التغيير|emphasise the importance {of/from/to} sleep=يشدّد على أهمية النوم|emphasis,n,تشديد أو تركيز;emphatic,adj,حازم قاطع
encounter|كثيراً ما يواجه المستخدمون الجدد الخطأ نفسه.|encounter {difficulties/with difficulties/to difficulties}=يواجه صعوبات|a {chance/hazard/suddenly} encounter=لقاء بالمصادفة|
endeavour|تأليف كتاب مسعى يعيشه المرء وحده.|an {ambitious/ambition/ambitiously} endeavour=مسعى طموح|endeavour {to/for/in} help=يسعى إلى المساعدة|
enhance|الإضاءة الجيدة تحسّن أي غرفة.|enhance the {quality/qualify/equality} of life=يحسّن جودة الحياة|{greatly/highly/strong} enhance=يحسّن كثيراً|enhancement,n,تحسين
erratic|أظهر الخادم سلوكاً متقلباً طوال اليوم.|erratic {behaviour/behave/behaving}=سلوك متقلب|an erratic sleep {pattern/patron/model}=نمط نوم غير منتظم|erratically,adv,بصورة متقلبة
exacerbate|لن يفعل الصراخ سوى أن يفاقم المشكلة.|{further/farther/furthest} exacerbate the problem=يزيد المشكلة تفاقماً|exacerbate {tensions/tensed/tensely}=يؤجّج التوترات|exacerbation,n,تفاقم
exceed|يجب ألا تتجاوز التكاليف الميزانية.|exceed {expectations/expecting/expectancy}=يفوق التوقعات|exceed the speed {limit/limitation/border}=يتجاوز السرعة المسموحة|excess,n,فائض أو إفراط;excessive,adj,مفرط
explicit|أعطت الفريق تعليمات صريحة.|explicit {instructions/instructors/constructions}=تعليمات صريحة|be explicit {about/from/at} the goal=يكون صريحاً بشأن الهدف|explicitly,adv,صراحةً;implicit,opp,ضمني
feasible|الخطة طموحة لكنها ممكنة التنفيذ.|{economically/economy/economics} feasible=مجدٍ اقتصادياً|a feasible {solution/solve/solving}=حل قابل للتنفيذ|feasibility,n,جدوى أو قابلية التنفيذ
fluctuate|تتذبذب الأسعار مع المواسم.|fluctuate {between/among/inside} 10 and 20 degrees=يتذبذب بين 10 و20 درجة|{wildly/strong/highly} fluctuate=يتذبذب بشدة|fluctuation,n,تذبذب
foster|تنمّي المجموعات الصغيرة نقاشاً صادقاً.|foster a {sense/sensor/sensitive} of community=ينمّي الشعور بالانتماء|foster {cooperation/cooperative/cooperate}=يعزّز التعاون|
hinder|قد يعيق سوء التخطيط التقدم.|hinder {progress/progressive/progressed}=يعيق التقدم|hinder him {from/of/to} finishing=يعيقه عن الإنهاء|hindrance,n,عائق
implement|استغرق تطبيق النظام الجديد سنة.|implement a {policy/police/politic}=يطبّق سياسة|{fully/fullness/filled} implement the plan=ينفّذ الخطة كاملة|implementation,n,تنفيذ أو تطبيق
implication|فكّر في كل تبعة قبل أن تقرر.|{have/do/make} serious implications for=له تبعات خطيرة على|the implications {of/from/to} the decision=تبعات القرار|imply,v,يلمّح إلى أو يعني ضمناً
incentive|المكافأة حافز قوي للإنهاء مبكراً.|{offer/do/say} an incentive=يقدّم حافزاً|{tax/taxi/taxing} incentives=حوافز ضريبية|incentivise,v,يحفّز
inevitable|كان بعض التأخير حتمياً.|{almost/most/mostly of} inevitable=شبه حتمي|an inevitable {consequence/sequence/consequent} of growth=عاقبة حتمية للنمو|inevitably,adv,حتماً لا محالة;inevitability,n,حتمية
inherent|كل استثمار ينطوي على مخاطرة ملازمة له.|inherent {in/at/by} the system=متأصّل في النظام|an inherent {weakness/weaken/weakly}=ضعف متأصّل|inherently,adv,بطبيعته
integrity|تُحترم لنزاهتها.|{academic/academy/academically} integrity=النزاهة الأكاديمية|a person {of/from/by} integrity=شخص نزيه|
intricate|كان الباب مغطى بنقوش دقيقة.|intricate {details/detailed/detain}=تفاصيل دقيقة|an intricate {pattern/patron/pattering}=نقش دقيق التفاصيل|intricacy,n,دقة التفاصيل أو تعقيدها
legitimate|أثاروا مخاوف مشروعة.|{perfectly/perfect/perfection} legitimate=مشروع تماماً|a legitimate {reason/reasoned/reasoner}=سبب مشروع|legitimacy,n,شرعية
lucrative|ترك وظيفة مُربحة ليعمل في التعليم.|{highly/heavily/deeply} lucrative=مُربح جداً|a lucrative {deal/dealer/dealt}=صفقة مُربحة|
meticulous|كان التقرير ثمرة بحث شديد الدقة.|meticulous {attention/intention/attendance} to detail=عناية شديدة بالتفاصيل|meticulous {about/from/at} her notes=شديدة العناية بملاحظاتها|meticulously,adv,بعناية شديدة
mitigate|تساعد الأشجار على تخفيف حر الصيف.|mitigate the {impact/impart/compact} of the crisis=يخفّف أثر الأزمة|mitigate {risks/risky/from risks}=يقلّل المخاطر|mitigation,n,تخفيف
notion|رفض فكرة أن الموهبة تكفي.|{reject/object/disagree} the notion=يرفض الفكرة|a {vague/vacant/wavy} notion=فكرة غامضة|
obsolete|ذلك الجهاز متقادم الآن.|{become/make/do} obsolete=يصبح متقادماً|{render/do/bring} the device obsolete=يجعل الجهاز متقادماً|obsolescence,n,تقادم
outcome|لم يستطع أحد أن يتنبأ بالنتيجة.|the {final/finale/finally} outcome=النتيجة النهائية|{predict/predicate/protect} the outcome=يتنبأ بالنتيجة|
overlook|يسهل إغفال الأخطاء الصغيرة.|{easily/easy/ease} overlooked=يسهل إغفاله|overlook {a detail/from a detail/on a detail}=يغفل عن تفصيل|
paramount|النظافة في المستشفى بالغة الأهمية.|of paramount {importance/important/import}=بالغ الأهمية|be paramount {to/at/from} us=بالغ الأهمية عندنا|
perceive|ينظر الناس إلى الحدث نفسه بطرق مختلفة.|perceive it {as/like/to} a threat=ينظر إليه بوصفه تهديداً|be {widely/wide/width} perceived as fair=يراه كثيرون عادلاً|perception,n,إدراك أو نظرة;perceptive,adj,نافذ البصيرة
persistent|ينبغي فحص السعال المستمر.|persistent {in/on/of} his efforts=مثابر في جهوده|a persistent {problem/problematic/probably}=مشكلة مستمرة|persist,v,يثابر أو يستمر;persistence,n,مثابرة
pervasive|أصبحت الهواتف الذكية منتشرة في كل مكان.|{increasingly/increase/increased of} pervasive=يزداد انتشاراً|a pervasive {influence/influenza/fluency}=تأثير منتشر|pervade,v,ينتشر في أو يعمّ
pragmatic|نحتاج إلى نهج عملي في هذه المسألة.|{take/do/go} a pragmatic approach=يتبع نهجاً عملياً|pragmatic {about/from/for} the cost=عملي في مسألة التكلفة|pragmatism,n,الواقعية العملية
preliminary|تبدو النتائج الأولية واعدة.|preliminary {findings/founders/foundings}=نتائج أولية|a preliminary {stage/stadium/stair}=مرحلة تمهيدية|
prevalent|هذا الخطأ شائع بين المبتدئين.|prevalent {among/between/inside of} teenagers=شائع بين المراهقين|become {more/most of/very more} prevalent=يزداد شيوعاً|prevalence,n,انتشار أو شيوع;prevail,v,يسود
profound|ترك الكتاب أثراً عميقاً فيّ.|a profound {impact/impacted/compact} on society=أثر عميق في المجتمع|profound {changes/chances/changed}=تغيّرات عميقة|profoundly,adv,بعمق
prompt|قد يدفع الخبر إلى نقاش عام.|prompt him {to/for/in} act=يدفعه إلى التحرك|take prompt {action/act/actor}=يتخذ إجراءً سريعاً|promptly,adv,على الفور
reluctant|كان متردداً في طلب المساعدة.|reluctant {to/for/from} speak=متردد في الكلام|{understandably/understanding/understood} reluctant=متردد لأسباب مفهومة|reluctance,n,تردّد;reluctantly,adv,على مضض
resolve|تمكنوا من حل الخلاف بهدوء.|resolve a {conflict/conflicted/conflicting}=يحلّ نزاعاً|resolve {to/for/at} try again=يعقد العزم على المحاولة مجدداً|resolution,n,حلّ أو قرار;unresolved,adj,لم يُحلّ بعد
robust|يحتاج البرنامج إلى نظام متين للنسخ الاحتياطي.|a robust {defence/defend/defensive} of the plan=دفاع قوي عن الخطة|{prove/do/make} robust=يثبت أنه متين|robustness,n,متانة
scrutiny|خضع القرار لتدقيق الرأي العام.|come {under/to/below} scrutiny=يخضع للتدقيق|{withstand/understand/outstand} close scrutiny=يصمد أمام التدقيق|scrutinise,v,يدقّق في
stem from|ينبع معظم هذه الأخطاء من ضعف التواصل.|stem {directly/direct/director} from=ينبع مباشرة من|stem from a {lack/luck/leak} of sleep=ينبع من قلة النوم|
subtle|ثمة فرق دقيق بين الكلمتين.|a subtle {difference/differ/different}=فرق دقيق|a subtle {hint/hunt/hinge}=تلميح خفيّ|subtlety,n,دقة أو خفاء;subtly,adv,بخفاء
surpass|يُتوقع أن تتخطى المبيعات رقم العام الماضي القياسي.|{far/long/wide} surpass=يفوق بكثير|surpass all {expectations/excepting/expecting}=يفوق كل التوقعات|unsurpassed,adj,لا يُضاهى
sustain|يصعب الحفاظ على الانتباه ساعات.|sustain {growth/grown/grower}=يحافظ على النمو|sustain an {injury/injured/injure}=يُصاب بجرح|sustainable,adj,مستدام;sustainability,n,استدامة
tangible|أثمر المشروع فوائد ملموسة.|tangible {evidence/evident/evidences}=دليل ملموس|{produce/product/productive} tangible results=يُثمر نتائج ملموسة|intangible,opp,غير ملموس
undermine|قد يقوّض النقد المستمر الثقة.|undermine {confidence/confident/confidential}=يقوّض الثقة|{seriously/serious/seriousness} undermine=يقوّض بشدة|
unprecedented|سبّبت العاصفة أضراراً غير مسبوقة.|{on/at/by} an unprecedented scale=على نطاق غير مسبوق|an unprecedented {rise/arise/arouse} in prices=ارتفاع غير مسبوق في الأسعار|precedent,n,سابقة
versatile|هي مهندسة متعددة المهارات.|a versatile {tool/toll/tall}=أداة متعددة الاستخدامات|{extremely/extreme/extremity} versatile=متعدد الاستخدامات إلى حد بعيد|versatility,n,تعدّد المهارات أو الاستخدامات
viable|الطاقة الشمسية الآن خيار قابل للنجاح.|a viable {alternative/alternation/altering}=بديل قابل للنجاح|{financially/finance/financial} viable=قابل للنجاح مالياً|viability,n,قابلية النجاح
vulnerable|الأنظمة القديمة معرّضة للهجوم.|vulnerable {to/from/for} attack=معرّض للهجوم|{particularly/particular/participating} vulnerable=معرّض للخطر بوجه خاص|vulnerability,n,هشاشة أو قابلية التعرّض للخطر
warrant|تستدعي هذه الأعراض زيارة الطبيب.|warrant {further/farther/furthest} investigation=يستدعي مزيداً من التحقيق|warrant {attention/attentive/intention}=يستحق الانتباه|unwarranted,adj,لا مبرّر له
widespread|حظيت الفكرة بتأييد واسع.|{gain/beat/arrive} widespread support=يحظى بتأييد واسع|widespread {use/used/useful}=استخدام واسع|
yield|لم تُثمر التجربة نتائج واضحة.|yield {results/to results/with results}=يُثمر نتائج|yield {to/for/at} pressure=يرضخ للضغط|`;
const COL = new Map(COL_.split('\n').map(l => { const [w, ct, a, b, f] = l.split('|'); return [w, { ct, co: [a, b].map(x => x.split('=')), fa: f ? f.split(';').map(x => x.split(',')) : [] }]; }));
PACK.forEach(x => x.ct = COL.get(x.w)?.ct || '');
// A situation for every idiom and proverb: the learner picks or writes what fits it.
const SIT = new Map(`break the ice|اجتمعتَ بزملاء جدد، والجميع صامت محرَج، فتروي طرفة ليبدأ الحديث.
a piece of cake|يسألك صديقك عن امتحان أنهيته في عشر دقائق دون عناء.
hit the nail on the head|لخّص زميلك سبب المشكلة في جملة واحدة، فإذا هي الوصف الدقيق الذي غاب عن الجميع.
once in a blue moon|يسألك أحدهم كم مرة تذهب إلى السينما، وآخر مرة ذهبت فيها كانت قبل سنتين.
under the weather|استيقظت مزكوماً وبك صداع خفيف، فتعتذر عن الخروج مساءً.
cost an arm and a leg|أصلحت سيارتك، فجاءت الفاتورة أضعاف ما توقعت.
bite the bullet|تؤجّل خلع ضرسك منذ أشهر خوفاً من الألم، ثم تقرر أن تذهب اليوم.
burn the midnight oil|موعد التسليم غداً، وما زلت تعمل على المشروع في الثالثة فجراً.
hit the books|انتهت العطلة والامتحانات قريبة، فتترك اللعب وتجلس إلى دروسك.
cut corners|استعمل المقاول مواد رديئة وتخطّى خطوات مهمة لينتهي بسرعة.
get the ball rolling|الجميع ينتظر من يبدأ المشروع، فتتولى أنت أول مهمة.
on the same page|قبل توزيع المهام، تريد أن تتأكد أن الفريق كله فهم الخطة بالطريقة نفسها.
back to square one|رُفض التصميم كله بعد شهر من العمل، وعليكم أن تبدؤوا من جديد.
the ball is in your court|أرسلت عرضك إلى العميل، ولم يبقَ إلا أن يقرر هو.
think outside the box|فشلت كل الحلول المعتادة، ويطلب المدير أفكاراً لم يجرّبها أحد.
go the extra mile|بقيت الممرضة بعد دوامها لتطمئن على مريض، ولم يطلب منها أحد ذلك.
call it a day|عملتم تسع ساعات، فتقترح أن تتوقفوا الآن وتكملوا غداً.
kill two birds with one stone|تزور عمّك في مدينة أخرى، وتشتري من سوقها ما تحتاج إليه في الرحلة نفسها.
let the cat out of the bag|كنتم تحضّرون حفلة مفاجئة، فذكرها أخوك سهواً أمام صاحبها.
spill the beans|يخفي صديقك خبراً، وأنت تلحّ عليه أن يقوله لك.
beat around the bush|يطيل زميلك المقدمات، ولا يذكر ما يريده منك.
bite off more than you can chew|وافق صديقك على ثلاث وظائف جزئية مع دراسته، فلم يستطع أن يتمّ أياً منها.
a blessing in disguise|فاتتك الطائرة فحزنت، ثم قابلت في المطار من عرض عليك وظيفة أحلامك.
by the skin of your teeth|علامة النجاح ستون، وحصلت على ستين بالضبط.
keep an eye on|ستترك حقيبتك دقيقة، وتطلب من صديقك أن ينتبه إليها.
get out of hand|بدأ الخلاف بمزحة، ثم ارتفعت الأصوات حتى لم يعد أحد يقدر على تهدئته.
in hot water|حذف موظف ملفات مهمة، فاستدعاه المدير غاضباً ليحاسبه.
cut to the chase|لديك دقيقتان فقط مع المدير، فتترك المقدمات وتذكر طلبك فوراً.
hang in there|صديقك متعب في الأسبوع الأخير من تدريب شاق، وتريد أن تشجّعه على الصبر.
miss the boat|ظل التسجيل مفتوحاً شهراً كاملاً، وتذكّرته بعد إغلاقه بيوم.
on thin ice|تأخّر الموظف مرتين، وقيل له إن المرة الثالثة تعني الفصل.
pull your leg|أخبرك أخوك بأن هاتفك انكسر، ثم ضحك وأخرجه سليماً من جيبه.
play it by ear|لا تعرفون كيف سيكون الطقس، فتقررون أن تختاروا وجهتكم في الطريق.
rule of thumb|لا تملك ميزاناً، فتقدّر الأرز بكأس لكل شخصين كما يفعل معظم الناس.
see eye to eye|يوافقك شريكك في كل قرار تقريباً، ونادراً ما تختلفان.
sit on the fence|طلبتَ رأي زميلك في الخلاف، فرفض أن ينحاز إلى أي طرف.
with a grain of salt|يبالغ صديقك في قصصه دائماً، فلا تصدّق كل ما يرويه.
the last straw|تحمّلت إزعاج جارك شهوراً، ثم جاء موقف صغير لم تستطع بعده أن تسكت.
the tip of the iceberg|اكتشف المدقق خطأين، ويتوقع أن المخفيّ أكبر بكثير.
turn a blind eye|رأى المراقب طالباً يغش، فتظاهر بأنه لم يره.
up in the air|لم يُحدَّد موعد السفر ولا مكانه حتى الآن.
weather the storm|مرّت الشركة بسنة خسائر قاسية، لكنها صمدت حتى تحسّن السوق.
a drop in the ocean|جمعتم مئة دينار، والمستشفى يحتاج إلى مليون.
learn the ropes|بدأت وظيفة جديدة، وتقضي أسبوعك الأول في معرفة كيف تسير الأمور فيها.
out of the blue|اتصل بك زميل لم تسمع عنه شيئاً منذ عشر سنوات، ودون أي مقدمات.
raise the bar|كان عرض زميلتك رائعاً، حتى صار الجميع مطالَباً بمستوى أعلى.
ring a bell|سمعت اسماً تشعر أنه مرّ بك من قبل، لكنك لا تذكر أين.
touch base|تريد مكالمة قصيرة مع زميلك يوم الأحد، لتعرفا أين وصل كل منكما.
the elephant in the room|يعرف الجميع أن الشركة على وشك الإفلاس، ولا أحد يذكر ذلك في الاجتماع.
a double-edged sword|يعينك الهاتف على الدراسة، ويشتّتك عنها في الوقت نفسه.
in the long run|الحذاء الجيد أغلى اليوم، لكنه يوفّر عليك المال بعد سنوات.
food for thought|طرح المحاضر سؤالاً ظل يشغل ذهنك أياماً.
a steep learning curve|البرنامج الجديد صعب في أسابيعه الأولى، وعليك أن تتعلم الكثير بسرعة.
jump on the bandwagon|افتتح جارك مقهى لأن الجميع يفتتحون مقاهي، لا لأنه يحب هذا العمل.
read between the lines|كتب لك صديقك «كل شيء بخير»، لكنك فهمت من أسلوبه أنه منزعج.
Actions speak louder than words|وعدك زميلك بالمساعدة عشر مرات، ولم يساعدك مرة واحدة.
Better late than never|وصلتك تهنئة صديقك بالتخرج بعد شهر كامل، ففرحت بها مع ذلك.
Practice makes perfect|يشكو أخوك من بطئه في الطباعة، فتنصحه بأن يتمرّن كل يوم حتى يتقنها.
The early bird catches the worm|وصلت قبل أن يفتح المتجر بساعة، فحصلت على آخر قطعة مخفّضة.
Don't judge a book by its cover|ترددت أمام مطعم قديم الواجهة، وصديقك يعرف أن طعامه ممتاز.
A bird in the hand is worth two in the bush|لديك عرض عمل مؤكد، وتفكر في رفضه انتظاراً لعرض أفضل قد لا يأتي.
Birds of a feather flock together|لاحظت أن محبي البرمجة في صفك يجلسون معاً دائماً.
When in Rome, do as the Romans do|سافرت إلى اليابان، ورأيت الناس يخلعون أحذيتهم عند الباب، ففعلت مثلهم.
There is no smoke without fire|كثر الكلام عن إفلاس الشركة، وترى أنه لا ينتشر من فراغ.
Don't count your chickens before they hatch|أجرى صديقك مقابلة عمل أمس، وبدأ اليوم يخطط كيف ينفق الراتب.
Don't put all your eggs in one basket|يريد صديقك أن يضع كل مدخراته في شركة واحدة.
Rome wasn't built in a day|تشعر بالإحباط لأنك لم تتقن الفرنسية بعد شهرين فقط.
Strike while the iron is hot|أُعجب المدير بفكرتك اليوم، وهذا أنسب وقت لتطلب ميزانيتها قبل أن يبرد حماسه.
Necessity is the mother of invention|انقطعت الكهرباء ولا شموع في البيت، فصنع جدّك مصباحاً من علبة وفتيل.
Too many cooks spoil the broth|يعدّل ستة أشخاص التصميم نفسه، وكل واحد يغيّر ما فعله الآخر، فساء العمل.
Look before you leap|يريد صديقك أن يترك وظيفته غداً، ولم يدرس ما سيحدث بعد ذلك.
Honesty is the best policy|كسرت شيئاً لصديقك، وتفكر: هل تخفي الأمر أم تخبره؟
All that glitters is not gold|يعد إعلان بربح كبير دون تعب، ويبهرك شكله، لكنك تشك فيه.
Every cloud has a silver lining|أُلغيت رحلتك، لكنك قضيت بسبب ذلك أسبوعاً جميلاً مع عائلتك.
The pen is mightier than the sword|غيّرت مقالة صحفي رأي الناس، بعد أن عجزت القوة عن ذلك.
Slow and steady wins the race|يحفظ زميلك نصف صفحة كل يوم دون انقطاع، فسبق من كان يسرع ثم يتوقف.
Out of sight, out of mind|كان صديقك يتصل بك يومياً، ثم انتقل إلى بلد آخر ونسيك.
Absence makes the heart grow fonder|سافر أخوك للدراسة، ومنذ سفره ازداد تعلّقكم به.
No pain, no gain|تؤلمك عضلاتك بعد التمرين، فيذكّرك مدربك بأن النتيجة لا تأتي دون تعب.
You reap what you sow|أهمل الطالب دروسه طوال السنة، فرسب في آخرها.
Prevention is better than cure|تغيّر زيت السيارة في موعده كي لا يتعطل محركها.
Once bitten, twice shy|خدعك بائع على الإنترنت مرة، فصرت تخاف الشراء من أي موقع.
Easy come, easy go|ربح جارك مبلغاً في مسابقة، وأنفقه كله في أسبوع.
It takes two to tango|تشاجر أخواك، وكل منهما يلوم الآخر، وأنت ترى أنهما مسؤولان معاً.
Two heads are better than one|عجزت عن حل المسألة وحدك، فاقترح زميلك أن تفكرا فيها معاً.
Many hands make light work|نظّف عشرون متطوعاً الحديقة كلها في نصف ساعة.
Don't cry over spilt milk|انكسر كوبك المفضّل قبل أسبوع، وما زلت حزيناً عليه ولا سبيل إلى إصلاحه.
A friend in need is a friend indeed|مرضت أسبوعاً، فلم يبقَ إلى جانبك إلا صديق واحد.
When the cat's away, the mice will play|خرج المعلم من الصف، فترك الطلاب كتبهم وبدؤوا يلعبون.
Don't bite the hand that feeds you|يسخر الموظف علناً من الشركة التي درّبته ودفعت تكاليف دراسته.
Beggars can't be choosers|استعار صديقك سيارتك لأنه لا يملك غيرها، ثم اشتكى من لونها.
If it ain't broke, don't fix it|يريد زميلك أن يعيد كتابة برنامج يعمل بلا مشكلات منذ سنوات.
The grass is always greener on the other side|يظن صديقك أن كل وظيفة أخرى أفضل من وظيفته.
Curiosity killed the cat|فتحت أختك رسالة ليست لها، فوقعت في مشكلة كبيرة.
Where there's a will, there's a way|تعلّم رجل كفيف البرمجة رغم كل الصعوبات، لأنه أصرّ على ذلك.
You can't teach an old dog new tricks|حاولت مراراً أن تقنع جدّك بالدفع عبر الهاتف، ويعود في كل مرة إلى النقد.
Don't look a gift horse in the mouth|أهداك عمّك ساعة، فبدأت تبحث عن عيوبها.
Better safe than sorry|السماء صافية، ومع ذلك تأخذ المظلة احتياطاً.
Haste makes waste|كتبت التقرير على عجل، فامتلأ بالأخطاء واضطررت إلى كتابته من جديد.
Knowledge is power|قرأت قانون العمل قبل توقيع العقد، فاستطعت أن تفاوض وأنت واثق.
Time is money|تأخر الاجتماع نصف ساعة، والمدير منزعج لأن كل دقيقة تكلّف الشركة.`.split('\n').map(l => l.split('|')));
// Expressions that could fit the same situation are never offered against each other.
const SIMX = `let the cat out of the bag;spill the beans
burn the midnight oil;hit the books;go the extra mile
beat around the bush;cut to the chase
in hot water;on thin ice;get out of hand
break the ice;get the ball rolling
on the same page;see eye to eye;touch base
play it by ear;up in the air
hang in there;weather the storm;bite the bullet
learn the ropes;a steep learning curve;bite off more than you can chew
go the extra mile;raise the bar
the elephant in the room;turn a blind eye;the tip of the iceberg
get out of hand;the last straw
a blessing in disguise;a double-edged sword
with a grain of salt;read between the lines
by the skin of your teeth;miss the boat
Look before you leap;Better safe than sorry;Prevention is better than cure;Haste makes waste;Once bitten, twice shy;Don't count your chickens before they hatch
Slow and steady wins the race;Rome wasn't built in a day;Haste makes waste;Practice makes perfect;No pain, no gain;Where there's a will, there's a way
Two heads are better than one;Many hands make light work
A bird in the hand is worth two in the bush;Don't count your chickens before they hatch;Don't put all your eggs in one basket;Look before you leap;The grass is always greener on the other side
Don't judge a book by its cover;All that glitters is not gold;There is no smoke without fire
Strike while the iron is hot;The early bird catches the worm;Time is money
Beggars can't be choosers;Don't look a gift horse in the mouth;Don't bite the hand that feeds you
You reap what you sow;No pain, no gain;Practice makes perfect;Actions speak louder than words
Every cloud has a silver lining;Don't cry over spilt milk;Better late than never
Knowledge is power;The pen is mightier than the sword;Look before you leap
Honesty is the best policy;Actions speak louder than words
Necessity is the mother of invention;Where there's a will, there's a way
Curiosity killed the cat;Look before you leap;You reap what you sow`.split('\n').map(l => new Set(l.split(';')));
