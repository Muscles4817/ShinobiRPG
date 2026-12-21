# How fighting traditions break strategy down

Research behind the model in `docs/design/combat-ai-plan.md`, Part 2b (December 2026). The
question: does a model of five contests (distance, initiative, information, resources, position),
with approaches as choices of which contests to fight, match how people who study fighting break
strategy down? Five strands were read: boxing and MMA, fencing and Japanese swordsmanship,
military theory, fighting games and game AI, and the canon's fights.

**Verdict.** The five contests hold as the core. Nothing overturned them. Several traditions
independently drew lines the first sketch didn't, and the model took those in:

| First sketch               | Now                                                   | Backed by                                                    |
| -------------------------- | ----------------------------------------------------- | ------------------------------------------------------------ |
| Nothing above the contests | The purpose and the appetite for risk sit above       | Military aim; boxing's ahead coasts, behind gambles; game AI |
| Distance                   | Ground: the reach gap, the space, held or free        | Kendo's _maai_; boxing's ring-cutting and the clinch         |
| Initiative                 | Control; timing taken out as how every contest is won | Longsword _Vor_/_Nach_; rapier _tempo_; _sen_; doctrine      |
| Information                | Knowledge in three: kit, mind, sight                  | Fighting games (_yomi_); fencing feints; hiding              |
| Will as a possible contest | Inside state, and only where it changes behaviour     | Kendo's four sicknesses; Boyd's moral level                  |
| Not there                  | Threats in hand and set-ups banked                    | Chess evaluation; the canon's set-ups                        |
| Not there                  | The team layer                                        | Military allocation and joint plays; the canon               |
| The likely result          | The spread too, picked by appetite for risk           | Military friction                                            |

## Boxing and MMA

- **Ring generalship** is a judged quality: who decides where and how the fight happens.
- Distance widens into ranges, the clinch and the ground. Cutting off the ring is space, not
  distance.
- Predictability is information: rhythm, feints and baits.
- Will and composure run down like a resource, but show only when they change what a fighter does.
- Styles: swarmer, out-boxer, counter-puncher, slugger. The boxer-puncher, who does everything, is
  a skill level, not an approach.
- Matchups go round in circles: Ali beat Foreman, Foreman beat Norton, Norton troubled Ali.
- A hurt fighter changes phase (the clinch). In grappling, position comes before the finish.
- The body is a reason for an approach, apart from skill.

## Fencing and Japanese swordsmanship

- Coaches (after Szabó) list tactics as blade work, footwork, distance, timing, initiative and
  mental skill, with timing and initiative apart.
- German longsword (Liechtenauer, as glossed by Ringeck): the art rests on _Vor_ (before, in
  control) and _Nach_ (after, answering). Control passes back and forth. _Indes_ is the instant of
  reading the bind and choosing.
- Italian rapier (Fabris, Capoferro): _tempo_ is a movement the foe makes in range; while they
  move they can't do anything else, and that is the opening.
- Kendo: _maai_ (the interval) is lopsided, since a quicker fighter's striking range is longer,
  and includes a mental interval. _Seme_ (pressure) creates surprise, fear, doubt and hesitation,
  which open a fighter (_kyo_) as surely as a dropped guard. _Zanshin_ guards the moment after
  one's own strike.
- The three _sen_: strike as they intend, as they move, or after they commit. Any can end with
  the striker in control, so timing and control are different things.
- Second intention and counter-time: a move made to draw a reply, then the reply punished.
  Fighters reason about each other two or three levels deep.
- The rules decide which approach pays: right of way weakens counter-attacks in foil and sabre,
  not in épée, where the counter-attacker is a mainstream type.
- Musashi: use the ground, know whether their strength is rising or failing, see the fight from
  their side, and don't fix on one way of fighting.

## Military theory

- Start with the aim; everything else serves it.
- Boyd's three levels: physical, mental, moral. The moral level matters when it makes someone
  flee, yield or freeze.
- Initiative is freedom of action. Tempo is how fast one acts and adapts against the enemy, a lens
  across everything.
- The OODA loop is mostly about orientation (reading the situation right), not speed. Deception
  works by making the other side misread.
- Teams: allocation, main effort, economy of force, one force fixes while another strikes,
  protecting the centre of gravity.
- Friction: plans meet chance; judge the spread, not only the likely result.
- Defence is the stronger form, and an attack has a culminating point past which it weakens.

## Fighting games and game AI

- Who has the turn (frame advantage) and spacing (footsies) are separate skills.
- Archetypes (rushdown, zoner, grappler) are choices of contest, and the kit limits which a
  character can take.
- _Yomi_ is reading the player, not the character. Conditioning teaches a foe a habit, then
  breaks it.
- In the FightingICE competition, a forward search that counted only health was beaten by one
  with more terms.
- Chess evaluation scores what predicts future material: mobility, king safety, threats.
- Utility AI weights considerations per character, which fits temperament as weights.

## The canon

- Knowledge decides fights, usually through a set-up or a teammate: Shikamaru reads Temari and
  banks the shadow until it reaches; Kakashi's team pins Zabuza.
- Resources and the body decide the rest: Lee against Gaara is the Gates against sand; Sasuke
  against Itachi turns on chakra.
- The purpose isn't always to win: Shikamaru gives up a won bout because he is spent, Itachi's
  real aim is hidden, Jiraiya's last fight is about getting word out.
- Composure changes behaviour: Neji's certainty about fate makes him slow to adapt to Naruto.

## Caveats

Several sites could not be reached from where this was researched (the main military manuals,
Musashi's and Yagyū's texts, some fencing references). Findings from those rest on search
snippets and secondary summaries. Each change to the model is backed by at least two traditions.

## Selected sources

- [Fencing tactics](https://en.wikipedia.org/wiki/Fencing_tactics),
  [Glossary of fencing](https://en.wikipedia.org/wiki/Glossary_of_fencing)
- [Ringeck's longsword gloss](https://www.wiktenauer.com/wiki/Sigmund_ain_Ringeck/David_Rawlings_LS_2003)
- [Tempo in Italian swordplay](https://www.chicagoswordplayguild.com/defining-tempo-in-italian-swordplay-its-tactical-implications)
- [Maai](https://en.wikipedia.org/wiki/Maai), [Zanshin](https://en.wikipedia.org/wiki/Zanshin),
  [the four sicknesses](https://kendostar.com/blogs/kendostar-blog/shikai-the-four-sicknesses-of-kendo)
- [The Book of Five Rings](https://en.wikipedia.org/wiki/The_Book_of_Five_Rings)
- [MCDP 1, Warfighting](https://ClausewitzStudies.org/readings/mcdp1.pdf),
  [Principles of war](https://en.wikipedia.org/wiki/Principles_of_war)
- [Styles make fights](https://bleacherreport.com/articles/436663-styles-make-fights-or-whos-the-preacher-and-whos-the-bear),
  [the four boxing styles](https://blog.joinfightcamp.com/training/the-4-styles-of-boxing-which-one-are-you)
- [Analysing yomi](https://articles.starcitygames.com/articles/analyzing-and-dissecting-yomi-1/),
  [developing footsies](https://archive.supercombo.gg/t/developing-footsies/168593)
- [Piece-square tables](https://en.wikipedia.org/wiki/Piece-square_table)
- [Utility AI considerations](https://carloslab-ai.github.io/UtilityIntelligence/UtilityIntelligence/considerations/)
