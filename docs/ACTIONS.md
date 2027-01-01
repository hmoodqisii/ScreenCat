# ScreenCat actions

ScreenCat 1.5.0. The extended pack is listed in `assets/sprites/manifest.json`. Sheets live at `assets/sprites/<cat>/<action>.png`. The phone package embeds 3 of the 4 generated frames for each new action so the JSON stays under 2 MB. Every cat can play every action. Frequency is the personality weight in `tweak.js` (`NEW_ACTIONS`). A higher weight means the action is chosen more often when the cat is not walking. Walking between actions is required, so actions do not pin the cat in one place.

Weights: orange is the most active, Luna is gentler but still walks to a new spot after each action.

## Built-in actions

1. **walk** / مشي — Walks toward a new point on the screen. Cats: all. How often: between actions.
2. **sit** / جلوس — Sits for a short idle. Cats: all. How often: legacy idle.
3. **sleep** / نوم — Sleeps at night. Cats: all. How often: night only.
4. **groom** / تنظيف — Grooms its face. Cats: all. How often: legacy.
5. **play** / لعب — Playful pawing. Cats: all. How often: legacy and double-tap.
6. **peek** / اختلاس — Peeks. Cats: all. How often: legacy.
7. **jump** / قفز — Jumps in place. Cats: all. How often: personality jump chance.
8. **lick** / لعق — Licks the Island area or volume edge. Cats: all. How often: mission.
9. **stretch** / تمدد — Stretches. Cats: all except Luna prefers loaf. How often: legacy.
10. **lie** / استلقاء — Lies down. Cats: Luna more often. How often: legacy.
11. **happy** / سعادة — Happy bounce after a tap or mission. Cats: all. How often: gesture.
12. **chase** / مطاردة — Chases the finger after a long press. Cats: all. How often: gesture.
13. **charge** / شحن — Reacts while charging. Cats: all. How often: battery.
14. **turn** / التفات — Turns around. Cats: all. How often: legacy.

## New actions

15. **Roll over** (`roll_over`) / يتدحرج — Rolls onto its side and back. Stays in place, then walks on. Cats: orange, black, white, Luna, Qamar. Frames: 4. How often: personality weight in `NEW_ACTIONS`.
16. **Roll across** (`roll_across`) / يتدحرج عبر الشاشة — Rolls sideways across the screen. Travels while playing. Cats: orange, black, white, Luna, Qamar. Frames: 6. How often: personality weight in `NEW_ACTIONS`.
17. **Somersault** (`somersault`) / شقلبة — Tucks and flips forward. Travels while playing. Cats: orange, black, white, Luna, Qamar. Frames: 6. How often: personality weight in `NEW_ACTIONS`.
18. **Belly up** (`belly_up`) / على ظهره — Lies belly-up and paddles. Stays in place, then walks on. Cats: orange, black, white, Luna, Qamar. Frames: 4. How often: personality weight in `NEW_ACTIONS`.
19. **Zoomies** (`zoomies`) / ركض مجنون — Sprints in a burst. Travels while playing. Cats: orange, black, white, Luna, Qamar. Frames: 6. How often: personality weight in `NEW_ACTIONS`.
20. **Pounce** (`pounce`) / ينقض — Crouches, then springs forward. Travels while playing. Cats: orange, black, white, Luna, Qamar. Frames: 4. How often: personality weight in `NEW_ACTIONS`.
21. **Tail chase** (`tail_chase`) / يطارد ذيله — Spins after its own tail. Stays in place, then walks on. Cats: orange, black, white, Luna, Qamar. Frames: 6. How often: personality weight in `NEW_ACTIONS`.
22. **Side stretch** (`stretch_side`) / تمدد جانبي — Stretches out to one side. Stays in place, then walks on. Cats: orange, black, white, Luna, Qamar. Frames: 4. How often: personality weight in `NEW_ACTIONS`.
23. **Upward stretch** (`stretch_up`) / تمدد للأعلى — Reaches both paws upward. Stays in place, then walks on. Cats: orange, black, white, Luna, Qamar. Frames: 4. How often: personality weight in `NEW_ACTIONS`.
24. **Knead** (`knead`) / يعجن — Makes biscuits with alternating paws. Stays in place, then walks on. Cats: orange, black, white, Luna, Qamar. Frames: 6. How often: personality weight in `NEW_ACTIONS`.
25. **Yawn** (`yawn`) / يتثاءب — Opens a wide yawn. Stays in place, then walks on. Cats: orange, black, white, Luna, Qamar. Frames: 4. How often: personality weight in `NEW_ACTIONS`.
26. **Sneeze** (`sneeze`) / يعطس — Jerks forward with a sneeze. Stays in place, then walks on. Cats: orange, black, white, Luna, Qamar. Frames: 4. How often: personality weight in `NEW_ACTIONS`.
27. **Shake off** (`shake_off`) / ينفض نفسه — Shakes from head to tail. Stays in place, then walks on. Cats: orange, black, white, Luna, Qamar. Frames: 4. How often: personality weight in `NEW_ACTIONS`.
28. **Scratch ear** (`scratch_ear`) / يحك أذنه — Scratches behind one ear. Stays in place, then walks on. Cats: orange, black, white, Luna, Qamar. Frames: 4. How often: personality weight in `NEW_ACTIONS`.
29. **Loaf** (`loaf`) / جلسة الرغيف — Tucks paws into a loaf. Stays in place, then walks on. Cats: orange, black, white, Luna, Qamar. Frames: 4. How often: personality weight in `NEW_ACTIONS`.
30. **Curl up** (`curl_up`) / يتكور — Curls into a ball. Stays in place, then walks on. Cats: orange, black, white, Luna, Qamar. Frames: 4. How often: personality weight in `NEW_ACTIONS`.
31. **Peek from edge** (`peek_edge`) / يطل من الحافة — Peeks in from the screen edge. Travels while playing. Cats: orange, black, white, Luna, Qamar. Frames: 4. How often: personality weight in `NEW_ACTIONS`.
32. **Climb edge** (`climb_edge`) / يتسلق الحافة — Climbs along the screen edge. Travels while playing. Cats: orange, black, white, Luna, Qamar. Frames: 6. How often: personality weight in `NEW_ACTIONS`.
33. **Hang from top** (`hang_top`) / يتعلق من الأعلى — Hangs from the top edge. Travels while playing. Cats: orange, black, white, Luna, Qamar. Frames: 4. How often: personality weight in `NEW_ACTIONS`.
34. **Slide and land** (`slide_fall`) / ينزلق ويهبط — Slides down and lands. Travels while playing. Cats: orange, black, white, Luna, Qamar. Frames: 6. How often: personality weight in `NEW_ACTIONS`.
35. **Backflip** (`backflip`) / شقلبة خلفية — Flips backward and lands. Travels while playing. Cats: orange, black, white, Luna, Qamar. Frames: 6. How often: personality weight in `NEW_ACTIONS`.
36. **Play with yarn** (`yarn_play`) / يلعب بكرة صوف — Bats a yarn ball. Stays in place, then walks on. Cats: orange, black, white, Luna, Qamar. Frames: 6. How often: personality weight in `NEW_ACTIONS`.
37. **Bat butterfly** (`butterfly_bat`) / يضرب فراشة — Bats at a butterfly. Travels while playing. Cats: orange, black, white, Luna, Qamar. Frames: 6. How often: personality weight in `NEW_ACTIONS`.
38. **Chase mouse** (`mouse_chase`) / يطارد فأرا — Chases a toy mouse. Travels while playing. Cats: orange, black, white, Luna, Qamar. Frames: 6. How often: personality weight in `NEW_ACTIONS`.
39. **Chase laser** (`laser_chase`) / يطارد نقطة ليزر — Chases a laser dot. Travels while playing. Cats: orange, black, white, Luna, Qamar. Frames: 6. How often: personality weight in `NEW_ACTIONS`.
40. **Hiss** (`hiss`) / يفح — Hisses with mouth open. Stays in place, then walks on. Cats: orange, black, white, Luna, Qamar. Frames: 4. How often: personality weight in `NEW_ACTIONS`.
41. **Arch back** (`arch_back`) / يقوس ظهره — Arches its back. Stays in place, then walks on. Cats: orange, black, white, Luna, Qamar. Frames: 4. How often: personality weight in `NEW_ACTIONS`.
42. **Wiggle before jump** (`wiggle_jump`) / يهز قبل القفز — Wiggles, then jumps. Travels while playing. Cats: orange, black, white, Luna, Qamar. Frames: 4. How often: personality weight in `NEW_ACTIONS`.
43. **Head tilt** (`head_tilt`) / يميل رأسه — Tilts its head. Stays in place, then walks on. Cats: orange, black, white, Luna, Qamar. Frames: 4. How often: personality weight in `NEW_ACTIONS`.
44. **Slow blink** (`slow_blink`) / رمشة بطيئة — Blinks slowly. Stays in place, then walks on. Cats: orange, black, white, Luna, Qamar. Frames: 4. How often: personality weight in `NEW_ACTIONS`.
45. **Wave paw** (`wave_paw`) / يلوح بمخلبه — Waves one paw. Stays in place, then walks on. Cats: orange, black, white, Luna, Qamar. Frames: 4. How often: personality weight in `NEW_ACTIONS`.
46. **Sit pretty** (`sit_pretty`) / يجلس بأدب — Sits up tall. Stays in place, then walks on. Cats: orange, black, white, Luna, Qamar. Frames: 4. How often: personality weight in `NEW_ACTIONS`.
47. **Tip-toe walk** (`tiptoe`) / مشي على أطراف الأصابع — Walks high on its toes. Travels while playing. Cats: orange, black, white, Luna, Qamar. Frames: 6. How often: personality weight in `NEW_ACTIONS`.
48. **Spin** (`spin`) / يدور — Spins in place. Stays in place, then walks on. Cats: orange, black, white, Luna, Qamar. Frames: 6. How often: personality weight in `NEW_ACTIONS`.
49. **Dance** (`dance`) / يرقص — Steps side to side. Stays in place, then walks on. Cats: orange, black, white, Luna, Qamar. Frames: 6. How often: personality weight in `NEW_ACTIONS`.
50. **Hide and pop** (`hide_pop`) / يختبئ ثم يظهر — Ducks down, then pops up. Stays in place, then walks on. Cats: orange, black, white, Luna, Qamar. Frames: 6. How often: personality weight in `NEW_ACTIONS`.
51. **Sleep on side** (`sleep_side`) / ينام على جنبه — Sleeps stretched on its side. Stays in place, then walks on. Cats: orange, black, white, Luna, Qamar. Frames: 4. How often: personality weight in `NEW_ACTIONS`.
52. **Sleep curled** (`sleep_curl`) / ينام متكورا — Sleeps curled up. Stays in place, then walks on. Cats: orange, black, white, Luna, Qamar. Frames: 4. How often: personality weight in `NEW_ACTIONS`.
53. **Sleep belly up** (`sleep_belly`) / ينام على ظهره — Sleeps belly-up. Stays in place, then walks on. Cats: orange, black, white, Luna, Qamar. Frames: 4. How often: personality weight in `NEW_ACTIONS`.
54. **Crouch** (`crouch`) / ينخفض — Crouches low. Stays in place, then walks on. Cats: orange, black, white, Luna, Qamar. Frames: 4. How often: personality weight in `NEW_ACTIONS`.
55. **Leap** (`leap`) / يقفز بعيدا — Leaps forward. Travels while playing. Cats: orange, black, white, Luna, Qamar. Frames: 4. How often: personality weight in `NEW_ACTIONS`.
56. **Skid stop** (`skid_stop`) / يتوقف بانزلاق — Skids to a stop. Travels while playing. Cats: orange, black, white, Luna, Qamar. Frames: 4. How often: personality weight in `NEW_ACTIONS`.
57. **Look around** (`look_around`) / ينظر حوله — Looks left and right. Stays in place, then walks on. Cats: orange, black, white, Luna, Qamar. Frames: 4. How often: personality weight in `NEW_ACTIONS`.
58. **Sniff ground** (`sniff_ground`) / يشم الأرض — Sniffs the ground. Stays in place, then walks on. Cats: orange, black, white, Luna, Qamar. Frames: 4. How often: personality weight in `NEW_ACTIONS`.
59. **Paw the floor** (`paw_floor`) / يضرب الأرض — Pats the floor. Stays in place, then walks on. Cats: orange, black, white, Luna, Qamar. Frames: 4. How often: personality weight in `NEW_ACTIONS`.
60. **Chirp** (`chirp`) / يزقزق — Chirps with a small hop. Stays in place, then walks on. Cats: orange, black, white, Luna, Qamar. Frames: 4. How often: personality weight in `NEW_ACTIONS`.
61. **Chatter** (`chatter`) / يثرثر — Chatters at something above. Stays in place, then walks on. Cats: orange, black, white, Luna, Qamar. Frames: 4. How often: personality weight in `NEW_ACTIONS`.
62. **Groom belly** (`groom_belly`) / ينظف بطنه — Licks its belly. Stays in place, then walks on. Cats: orange, black, white, Luna, Qamar. Frames: 4. How often: personality weight in `NEW_ACTIONS`.
63. **Groom tail** (`groom_tail`) / ينظف ذيله — Licks its tail. Stays in place, then walks on. Cats: orange, black, white, Luna, Qamar. Frames: 4. How often: personality weight in `NEW_ACTIONS`.
64. **Balance** (`balance`) / يتوازن — Balances on the back paws. Stays in place, then walks on. Cats: orange, black, white, Luna, Qamar. Frames: 4. How often: personality weight in `NEW_ACTIONS`.
65. **Hop back** (`hop_back`) / يقفز للخلف — Hops backward. Travels while playing. Cats: orange, black, white, Luna, Qamar. Frames: 4. How often: personality weight in `NEW_ACTIONS`.
66. **Moonwalk** (`moonwalk`) / مشي خلفي — Steps backward. Travels while playing. Cats: orange, black, white, Luna, Qamar. Frames: 6. How often: personality weight in `NEW_ACTIONS`.
67. **Box jump** (`box_jump`) / قفزة صندوق — Jumps straight up. Stays in place, then walks on. Cats: orange, black, white, Luna, Qamar. Frames: 4. How often: personality weight in `NEW_ACTIONS`.
68. **Walk in a circle** (`circle_walk`) / يمشي في دائرة — Walks a small circle. Travels while playing. Cats: orange, black, white, Luna, Qamar. Frames: 6. How often: personality weight in `NEW_ACTIONS`.

Total listed actions: 68. New actions: 54.

## Extended pack

80 new actions, 4 generated frames each, for all five cats. Groups: fall, belly, belly touch, finger play, faces, and misc. A single tap while the cat is belly-down plays a belly-touch action. Two taps, five taps, the top-center recovery taps, long-press carry, and Panic stay the same.

The sheets and manifest are the full art pack. The installable package embeds 3 frames per new action because embedding all 4 frames made the JSON larger than 2 MB.
