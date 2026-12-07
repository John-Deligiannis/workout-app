/* Overload exercise library. Original descriptions and cues.
   Row: [id, name, primary, secondary(csv), equipment(+ joined, first = load type), pattern, flags, setup, cues(| joined)]
   flags: u = unilateral (left/right logged separately), t = timed (seconds), a = assisted (load makes it easier) */
const MUSCLES = {
  chest: 'Chest', fdelt: 'Front delts', sdelt: 'Side delts', rdelt: 'Rear delts', lats: 'Lats',
  upback: 'Upper back', traps: 'Traps', biceps: 'Biceps', triceps: 'Triceps', forearms: 'Forearms',
  abs: 'Abs', obliques: 'Obliques', lowback: 'Lower back', glutes: 'Glutes', quads: 'Quads',
  hams: 'Hamstrings', adductors: 'Adductors', abductors: 'Abductors', calves: 'Calves'
};
const EQUIPMENT = {
  bb: 'Barbell', rack: 'Squat rack', bench: 'Bench', db: 'Dumbbells', cable: 'Cable station',
  machine: 'Machines', smith: 'Smith machine', ez: 'EZ bar', trap: 'Trap bar', kb: 'Kettlebells',
  band: 'Bands', pullup: 'Pull-up bar', dip: 'Dip bars', bw: 'Bodyweight'
};
const PATTERNS = {
  hpush: 'Horizontal press', vpush: 'Vertical press', fly: 'Chest fly', hpull: 'Row', vpull: 'Vertical pull',
  pullover: 'Lat isolation', latraise: 'Lateral raise', reardelt: 'Rear delt', shrug: 'Shrug', curl: 'Curl',
  triext: 'Triceps extension', squat: 'Squat', hinge: 'Hinge', lunge: 'Single-leg', kext: 'Knee extension',
  kflex: 'Knee flexion', glute: 'Hip extension', adduct: 'Adduction', abduct: 'Abduction', calf: 'Calf raise',
  abs: 'Trunk flexion', core: 'Core stability', carry: 'Carry', forearm: 'Forearm'
};
const EXERCISE_ROWS = [
// ---------- Chest: presses
['bb_bench','Barbell Bench Press','chest','triceps,fdelt','bb+bench+rack','hpush','','Lie with your eyes under the bar, feet flat, shoulder blades squeezed together and down.','Lower the bar to your lower chest under control|Keep forearms vertical, elbows tucked roughly 45 to 70 degrees|Press up and slightly back toward the rack'],
['bb_incline','Incline Barbell Bench Press','chest','fdelt,triceps','bb+bench+rack','hpush','','Set the bench to about 30 degrees and unrack with the bar over your upper chest.','Touch just below the collarbones|Keep your upper back pinned to the pad|Drive the bar straight up'],
['bb_close_grip','Close-Grip Bench Press','triceps','chest,fdelt','bb+bench+rack','hpush','','Take a grip about shoulder width, a little narrower than your normal bench grip.','Keep elbows close to your sides on the way down|Touch the lower chest|Lock out by squeezing the triceps'],
['db_bench','Dumbbell Bench Press','chest','triceps,fdelt','db+bench','hpush','','Kick the dumbbells up from your knees as you lie back, wrists stacked over elbows.','Lower until you feel a deep chest stretch|Bring the bells up and slightly together|Keep shoulder blades set the whole set'],
['db_incline','Incline Dumbbell Press','chest','fdelt,triceps','db+bench','hpush','','Bench at 30 to 45 degrees, dumbbells at shoulder level, palms forward or slightly turned in.','Lower to the sides of your upper chest|Press up in a slight arc|Do not let the elbows flare straight out'],
['smith_bench','Smith Machine Bench Press','chest','triceps,fdelt','smith+bench','hpush','','Position the bench so the bar lines up with your lower chest.','Unrack with a twist of the wrists|Lower under control to the chest|Press without bouncing'],
['smith_incline','Smith Machine Incline Press','chest','fdelt,triceps','smith+bench','hpush','','Incline bench placed so the bar meets your upper chest.','Shoulder blades back and down|Touch high on the chest|Press smoothly to just short of lockout'],
['mach_chest_press','Machine Chest Press','chest','triceps,fdelt','machine','hpush','','Set the seat so the handles line up with mid chest.','Keep your back on the pad|Lower until the handles reach your chest line|Press without shrugging'],
['mach_incline_press','Incline Machine Press','chest','fdelt,triceps','machine','hpush','','Adjust the seat so handles start around upper chest height.','Chest up, shoulders down|Let the handles come back for a full stretch|Press up and in'],
['pushup','Push-Up','chest','triceps,fdelt,abs','bw','hpush','','Hands slightly wider than shoulders, body in a straight line from head to heels.','Lower until your chest nearly touches the floor|Keep hips from sagging|Push the floor away'],
['deficit_pushup','Deficit Push-Up','chest','triceps,fdelt,abs','bw','hpush','','Hands on plates or handles so your chest can sink below hand level.','Sink into the stretch at the bottom|Brace your trunk|Press back up in one line'],
['dip_chest','Chest Dip','chest','triceps,fdelt','dip','hpush','','Support yourself on the bars, lean your torso forward slightly.','Lower until shoulders are just below elbows|Keep the forward lean|Press back to straight arms'],
['assisted_dip','Assisted Dip (Machine)','chest','triceps,fdelt','machine','hpush','a','Set the counterweight, kneel or stand on the pad.','Lean slightly forward|Lower to a comfortable deep stretch|Less assistance over time means progress'],
// ---------- Chest: flys
['db_fly','Dumbbell Fly','chest','fdelt','db+bench','fly','','Lie flat with dumbbells above your chest, palms facing each other, elbows softly bent.','Open wide in an arc until you feel a stretch|Keep the elbow bend fixed|Hug the bells back together'],
['incline_db_fly','Incline Dumbbell Fly','chest','fdelt','db+bench','fly','','Bench at about 30 degrees, bells over the upper chest.','Lower out to the sides with soft elbows|Stop at a strong stretch|Squeeze up through the chest'],
['cable_fly','Cable Fly','chest','fdelt','cable','fly','','Pulleys at shoulder height, take a staggered stance in the middle.','Arms wide with a slight bend|Bring hands together in front of your chest|Control the return into a stretch'],
['cable_fly_low','Low-to-High Cable Fly','chest','fdelt','cable','fly','','Pulleys set low, stand centered and lean slightly forward.','Sweep the handles up and together to chin height|Keep elbows softly bent|Lower slowly'],
['pec_deck','Pec Deck','chest','fdelt','machine','fly','','Seat height puts the handles at mid chest, back flat on the pad.','Start with a deep stretch|Bring the handles together without shrugging|Pause briefly when they meet'],
// ---------- Shoulders: vertical press
['ohp','Standing Overhead Press','fdelt','triceps,sdelt,upback','bb+rack','vpush','','Bar on the front of your shoulders, hands just outside shoulder width, glutes squeezed.','Move your head back and press straight up|Bring your head through once the bar passes it|Lock out with the bar over mid foot'],
['db_ohp','Seated Dumbbell Shoulder Press','fdelt','triceps,sdelt','db+bench','vpush','','Bench upright, dumbbells at shoulder height.','Press up until arms are nearly straight|Lower to about ear level|Keep your lower back against the pad'],
['db_ohp_stand','Standing Dumbbell Press','fdelt','triceps,sdelt,abs','db','vpush','','Stand tall with dumbbells at your shoulders, ribs down.','Brace before every rep|Press straight overhead|Lower under control'],
['arnold','Arnold Press','fdelt','sdelt,triceps','db+bench','vpush','','Start with palms facing you at chin height.','Rotate the palms forward as you press|Finish overhead with palms forward|Reverse the rotation on the way down'],
['mach_shoulder_press','Machine Shoulder Press','fdelt','triceps,sdelt','machine','vpush','','Seat height puts the handles at or just below shoulder level.','Press up without arching|Lower to a full stretch|Keep your neck relaxed'],
['smith_ohp','Smith Machine Overhead Press','fdelt','triceps,sdelt','smith+bench','vpush','','Bench upright, bar path just in front of your face.','Press to just short of lockout|Lower to chin height|Keep your torso still'],
['landmine_press','Landmine Press','fdelt','chest,triceps','bb','vpush','u','One end of the bar anchored, hold the other end at shoulder height.','Press up and forward|Let the shoulder blade move with the arm|Brace your trunk'],
['kb_press','Kettlebell Overhead Press','fdelt','triceps,sdelt','kb','vpush','u','Kettlebell in the rack position, wrist straight, bell resting on your forearm.','Squeeze glutes and brace|Press up until the arm is vertical|Lower back to the rack position'],
['pike_pushup','Pike Push-Up','fdelt','triceps','bw','vpush','','Hips high so your body forms an upside-down V, hands shoulder width.','Lower the top of your head toward the floor|Keep hips high|Press back up'],
// ---------- Shoulders: lateral & rear
['db_lat_raise','Dumbbell Lateral Raise','sdelt','traps','db','latraise','','Stand tall, dumbbells at your sides, slight bend in the elbows.','Raise out to the sides until arms are about level|Lead with the elbows|Lower slowly'],
['cable_lat_raise','Cable Lateral Raise','sdelt','','cable','latraise','u','Pulley low, handle in the hand farthest from the stack.','Sweep the arm out and up to shoulder height|Keep tension at the bottom|Control the return'],
['mach_lat_raise','Machine Lateral Raise','sdelt','','machine','latraise','','Line up your shoulders with the pivot points.','Raise the pads with your elbows|Stop around shoulder height|Lower under control'],
['lean_lat_raise','Lean-Away Lateral Raise','sdelt','','db','latraise','u','Hold a post with one hand and lean away, dumbbell in the free hand.','Raise out to the side|Keep the lean steady|Get a deep stretch at the bottom'],
['band_lat_raise','Band Lateral Raise','sdelt','','band','latraise','','Stand on the band with handles at your sides.','Raise out to the sides|Pause at the top|Resist on the way down'],
['cable_upright_row','Cable Upright Row','sdelt','traps','cable','latraise','','Pulley low, rope or bar in a shoulder-width grip.','Pull the elbows up and out|Stop around chest height|Keep the bar close to your body'],
['reverse_pec_deck','Reverse Pec Deck','rdelt','upback','machine','reardelt','','Face the pad, handles at shoulder height.','Sweep the arms back in an arc|Keep a slight elbow bend|Do not shrug'],
['db_rear_fly','Bent-Over Rear Delt Fly','rdelt','upback','db','reardelt','','Hinge forward with a flat back, dumbbells hanging under your chest.','Raise the bells out to the sides|Lead with the pinkies|Lower slowly'],
['cable_rear_fly','Cable Reverse Fly','rdelt','upback','cable','reardelt','','Cross the cables at shoulder height, left hand holds the right cable.','Pull the arms apart and back|Keep elbows soft|Return with control'],
['face_pull','Face Pull','rdelt','upback,traps','cable','reardelt','','Rope at upper chest to face height.','Pull toward your forehead, hands splitting apart|Finish with elbows high|Squeeze the upper back'],
['band_pull_apart','Band Pull-Apart','rdelt','upback','band','reardelt','','Hold a band at shoulder height with straight arms.','Pull the band apart until it touches your chest|Keep shoulders down|Return slowly'],
// ---------- Back: rows
['bb_row','Barbell Bent-Over Row','upback','lats,rdelt,biceps,lowback','bb','hpull','','Hinge to roughly 45 degrees or lower, flat back, bar hanging at your knees.','Pull the bar to your lower ribs|Keep the torso angle fixed|Lower to a full hang'],
['pendlay','Pendlay Row','upback','lats,rdelt,biceps,lowback','bb','hpull','','Torso near parallel to the floor, bar resting on the ground each rep.','Pull explosively to the lower chest|Return the bar to the floor|Reset your brace each rep'],
['db_row','One-Arm Dumbbell Row','lats','upback,rdelt,biceps','db+bench','hpull','u','One knee and hand on the bench, back flat, dumbbell hanging.','Pull the elbow toward your hip|Let the shoulder reach down at the bottom|Avoid twisting the torso'],
['chest_supported_row','Chest-Supported Dumbbell Row','upback','lats,rdelt,biceps','db+bench','hpull','','Lie chest down on an incline bench, dumbbells hanging.','Row the elbows back|Squeeze the shoulder blades|Lower to a full stretch'],
['seal_row','Seal Row','upback','lats,rdelt,biceps','bb+bench','hpull','','Lie face down on a raised flat bench, bar hanging below.','Pull the bar into the bench|Keep your chest on the pad|Lower all the way'],
['cable_row','Seated Cable Row','lats','upback,rdelt,biceps','cable','hpull','','Sit with feet braced, knees soft, close-grip handle.','Pull to your stomach|Keep the torso mostly upright|Let the shoulders stretch forward on the return'],
['cable_row_wide','Wide-Grip Cable Row','upback','rdelt,lats,biceps','cable','hpull','','Wide bar attachment, sit tall.','Pull the bar to your lower chest|Elbows travel out at about 45 degrees|Pause and squeeze'],
['mach_row','Machine Row','upback','lats,rdelt,biceps','machine','hpull','','Chest on the pad, handles at arm length.','Drive the elbows back|Squeeze the upper back|Control the stretch'],
['tbar_row','T-Bar Row','upback','lats,rdelt,biceps,lowback','bb','hpull','','Straddle a landmine bar with a close-grip handle, hinge forward.','Pull the handle to your chest|Keep your back flat|Lower to a full hang'],
['inverted_row','Inverted Row','upback','lats,rdelt,biceps','bw+rack','hpull','','Bar set around waist height, hang underneath with a straight body.','Pull your chest to the bar|Keep hips up|Lower to straight arms'],
['kb_row','Kettlebell Row','lats','upback,biceps','kb','hpull','u','Staggered stance, hand on a support, bell hanging.','Pull toward your hip|Squeeze at the top|Full stretch at the bottom'],
['band_row','Band Row','upback','lats,biceps','band','hpull','','Anchor the band at chest height and step back.','Pull your hands toward your ribs|Squeeze shoulder blades together|Return slowly'],
['meadows_row','Meadows Row','lats','upback,rdelt,biceps','bb','hpull','u','Stand side-on to a landmine bar, grab the thick end overhand.','Row the elbow high and back|Keep the hips square|Lower to a deep stretch'],
['single_cable_row','Single-Arm Cable Row','lats','upback,biceps','cable','hpull','u','Pulley at mid height, staggered stance.','Pull the elbow back past your torso|Allow a little rotation at the stretch|Control the return'],
// ---------- Back: vertical pulls
['pullup','Pull-Up','lats','biceps,upback','pullup','vpull','','Hang with an overhand grip slightly wider than shoulders.','Pull your chest toward the bar|Drive the elbows down|Lower to a full hang each rep'],
['chinup','Chin-Up','lats','biceps,upback','pullup','vpull','','Hang with palms facing you about shoulder width.','Pull until your chin clears the bar|Keep ribs down|Lower all the way'],
['assisted_pullup','Assisted Pull-Up (Machine)','lats','biceps,upback','machine','vpull','a','Set the counterweight and kneel on the pad.','Pull your chest up toward the handles|Lower to a full stretch|Reduce assistance as you get stronger'],
['lat_pulldown','Lat Pulldown','lats','biceps,upback','cable','vpull','','Thighs locked under the pad, grip slightly wider than shoulders.','Pull the bar to your upper chest|Lean back only slightly|Let the arms fully extend at the top'],
['close_pulldown','Close-Grip Pulldown','lats','biceps,upback','cable','vpull','','Neutral close-grip handle, thighs under the pad.','Pull the handle to your upper chest|Drive elbows down to your sides|Stretch fully at the top'],
['single_pulldown','Single-Arm Lat Pulldown','lats','biceps','cable','vpull','u','Single handle on a high pulley, kneel or sit facing the stack.','Pull the elbow down to your side|Keep the torso still|Reach up fully'],
['mach_pulldown','Machine Pulldown','lats','biceps,upback','machine','vpull','','Seat set so you reach the handles at full stretch.','Pull the handles down to your shoulders|Squeeze the lats|Control the return'],
['band_pulldown','Band Lat Pulldown','lats','biceps','band','vpull','','Anchor the band high and kneel underneath.','Pull your hands to your shoulders|Elbows drive down|Return slowly'],
['straight_arm_pulldown','Straight-Arm Pulldown','lats','','cable','pullover','','High pulley with a bar or rope, hinge slightly at the hips.','Sweep the bar down to your thighs with straight arms|Squeeze the lats|Let it rise to a stretch'],
['db_pullover','Dumbbell Pullover','lats','chest','db+bench','pullover','','Lie across or along a bench, hold one dumbbell over your chest.','Lower the bell back behind your head|Keep elbows slightly bent|Pull back over the chest'],
// ---------- Traps
['bb_shrug','Barbell Shrug','traps','forearms','bb','shrug','','Hold the bar at arm length in front of your thighs.','Lift your shoulders straight up toward your ears|Pause at the top|Lower fully'],
['db_shrug','Dumbbell Shrug','traps','forearms','db','shrug','','Dumbbells at your sides, stand tall.','Shrug straight up|Hold for a beat|Lower slowly'],
['trap_shrug','Trap Bar Shrug','traps','forearms','trap','shrug','','Stand inside the trap bar holding the handles.','Elevate the shoulders|Pause|Lower under control'],
// ---------- Biceps
['bb_curl','Barbell Curl','biceps','forearms','bb','curl','','Stand with the bar at arm length, shoulder-width underhand grip.','Curl without swinging|Keep elbows near your sides|Lower all the way'],
['ez_curl','EZ-Bar Curl','biceps','forearms','ez','curl','','Grip the angled part of the EZ bar.','Curl to your upper chest|Elbows stay still|Control the lowering'],
['db_curl','Dumbbell Curl','biceps','forearms','db','curl','','Dumbbells at your sides, palms forward.','Curl both bells or alternate sides|Squeeze at the top|Lower to straight arms'],
['hammer_curl','Hammer Curl','biceps','forearms','db','curl','','Dumbbells at your sides, palms facing each other.','Curl with a neutral grip|Keep upper arms still|Lower slowly'],
['incline_curl','Incline Dumbbell Curl','biceps','','db+bench','curl','','Sit back on a bench set to about 45 degrees, arms hanging.','Curl without moving the elbows forward|Feel the stretch at the bottom|Lower fully'],
['preacher_curl','EZ-Bar Preacher Curl','biceps','','ez+bench','curl','','Armpits snug over the preacher pad.','Lower until arms are nearly straight|Curl up without lifting off the pad|Slow negatives'],
['mach_preacher','Machine Preacher Curl','biceps','','machine','curl','','Seat height puts your armpits at the top of the pad.','Curl through a full range|Pause at the top|Control the stretch'],
['cable_curl','Cable Curl','biceps','forearms','cable','curl','','Low pulley with a straight bar or EZ attachment.','Curl to your chest|Keep elbows fixed|Resist on the way down'],
['bayesian_curl','Behind-the-Body Cable Curl','biceps','','cable','curl','u','Low pulley behind you, step forward so the arm trails back.','Curl while keeping the elbow behind your torso|Squeeze at the top|Return to a deep stretch'],
['spider_curl','Spider Curl','biceps','','db+bench','curl','','Lie chest down on an incline bench, arms hanging straight down.','Curl up without swinging|Squeeze hard at the top|Lower to straight arms'],
['conc_curl','Concentration Curl','biceps','','db','curl','u','Seated, elbow braced against the inside of your thigh.','Curl toward your shoulder|Turn the pinky up slightly at the top|Lower fully'],
['band_curl','Band Curl','biceps','','band','curl','','Stand on the band, handles at your sides.','Curl to shoulder height|Keep elbows pinned|Return slowly'],
['reverse_curl','Reverse-Grip EZ Curl','forearms','biceps','ez','curl','','Overhand grip on the EZ bar.','Curl up keeping wrists straight|Elbows stay at your sides|Lower under control'],
// ---------- Triceps
['pushdown','Cable Triceps Pushdown','triceps','','cable','triext','','High pulley with a straight or V bar, elbows at your sides.','Press down until arms are straight|Keep elbows still|Let the forearms come up to about parallel'],
['rope_pushdown','Rope Pushdown','triceps','','cable','triext','','High pulley with a rope, elbows tucked.','Push down and spread the rope at the bottom|Squeeze the triceps|Control the return'],
['oh_cable_ext','Overhead Cable Triceps Extension','triceps','','cable','triext','','Face away from a high or mid pulley holding a rope over your head.','Extend the arms forward and up|Keep elbows pointed ahead|Stretch deeply behind your head'],
['skullcrusher','EZ-Bar Skull Crusher','triceps','','ez+bench','triext','','Lie on a bench with the EZ bar over your forehead, arms angled slightly back.','Bend at the elbows to lower the bar behind your head|Keep upper arms still|Extend back up'],
['db_skull','Dumbbell Skull Crusher','triceps','','db+bench','triext','','Lie on a bench holding dumbbells over your chest, palms facing in.','Lower the bells beside your head|Elbows stay pointed up|Extend fully'],
['db_oh_ext','Overhead Dumbbell Extension','triceps','','db','triext','','Hold one dumbbell overhead with both hands, seated or standing.','Lower behind your head|Keep elbows narrow|Press back to straight arms'],
['mach_tri_ext','Machine Triceps Extension','triceps','','machine','triext','','Elbows on the pad lined up with the pivot.','Extend to straight arms|Squeeze at lockout|Return slowly'],
['dip_tri','Triceps Dip','triceps','chest,fdelt','dip','triext','','Support yourself on the bars with a tall, upright torso.','Lower until upper arms are about parallel to the floor|Keep elbows back|Press to lockout'],
['bench_dip','Bench Dip','triceps','chest,fdelt','bw+bench','triext','','Hands on a bench behind you, legs out in front.','Lower by bending the elbows|Keep hips close to the bench|Press back up'],
['kickback','Cable Triceps Kickback','triceps','','cable','triext','u','Low pulley, hinge forward, upper arm parallel to your torso.','Extend the arm back until straight|Hold the upper arm still|Return under control'],
['band_pushdown','Band Pushdown','triceps','','band','triext','','Band anchored high, elbows at your sides.','Push down to straight arms|Squeeze|Return slowly'],
// ---------- Quads: squats
['bb_squat','Barbell Back Squat','quads','glutes,adductors,lowback','bb+rack','squat','','Bar on your upper back, feet about shoulder width, toes slightly out.','Brace, then sit down between your hips|Knees track over toes|Drive up keeping the chest proud'],
['front_squat','Front Squat','quads','glutes,adductors,upback','bb+rack','squat','','Bar resting on the front of the shoulders, elbows high.','Sit straight down with an upright torso|Keep elbows up|Drive up through the whole foot'],
['goblet_squat','Goblet Squat','quads','glutes,adductors','db','squat','','Hold one dumbbell vertically against your chest.','Sit down between your knees|Keep the chest tall|Stand up by pushing the floor away'],
['kb_goblet','Kettlebell Goblet Squat','quads','glutes,adductors','kb','squat','','Hold the kettlebell by the horns at chest height.','Squat as deep as you can with a flat back|Elbows inside the knees|Stand tall'],
['hack_squat','Hack Squat','quads','glutes','machine','squat','','Back flat on the pad, feet shoulder width in the middle of the platform.','Lower as deep as you can control|Knees travel forward freely|Press up without locking hard'],
['leg_press','Leg Press','quads','glutes,adductors','machine','squat','','Feet shoulder width in the middle of the platform, lower back on the pad.','Lower until knees are near your chest|Keep hips from rolling up|Press through the whole foot'],
['smith_squat','Smith Machine Squat','quads','glutes','smith','squat','','Bar on the upper back, feet slightly in front of the bar.','Sit down and slightly back|Stay braced|Drive up evenly'],
['pendulum_squat','Pendulum Squat','quads','glutes','machine','squat','','Shoulders under the pads, feet mid platform.','Sink deep under control|Keep the back on the pad|Push up through the mid foot'],
['belt_squat','Belt Squat','quads','glutes,adductors','machine','squat','','Belt around the hips, stand on the platform.','Squat straight down|Keep the torso upright|Stand up fully'],
['bw_squat','Bodyweight Squat','quads','glutes','bw','squat','','Feet about shoulder width, arms forward for balance.','Sit down as deep as comfortable|Knees out over toes|Stand up tall'],
// ---------- Hinges
['deadlift','Conventional Deadlift','glutes','hams,lowback,upback,quads,forearms','bb','hinge','','Mid foot under the bar, hip-width stance, grip just outside the legs.','Pull the slack out of the bar first|Push the floor away and keep the bar close|Lock out with glutes, not by leaning back'],
['sumo_dl','Sumo Deadlift','glutes','adductors,quads,lowback,hams','bb','hinge','','Wide stance, toes out, grip inside the knees.','Spread the floor with your feet|Chest up, hips close to the bar|Stand up and squeeze the glutes'],
['rdl','Romanian Deadlift','hams','glutes,lowback','bb','hinge','','Start standing with the bar, soft knees.','Push the hips back as the bar slides down your thighs|Stop when the hamstrings are fully stretched|Drive hips forward to stand'],
['db_rdl','Dumbbell Romanian Deadlift','hams','glutes,lowback','db','hinge','','Dumbbells in front of your thighs, soft knees.','Hinge back keeping the bells close|Flat back throughout|Return by driving the hips forward'],
['sldl','Stiff-Leg Deadlift','hams','glutes,lowback','bb','hinge','','Bar on the floor, knees nearly straight.','Hinge down with a flat back|Feel the hamstrings load|Stand by extending the hips'],
['trap_dl','Trap Bar Deadlift','glutes','quads,hams,lowback,traps','trap','hinge','','Stand centered in the trap bar, handles at your sides.','Sit down to the handles with a flat back|Push the floor away|Lock out tall'],
['good_morning','Good Morning','hams','glutes,lowback','bb+rack','hinge','','Bar on your upper back, knees soft.','Push the hips back with a flat back|Lower until you feel a strong hamstring stretch|Drive the hips through to stand'],
['kb_swing','Kettlebell Swing','glutes','hams,lowback','kb','hinge','','Bell slightly in front of you, hinge and grip it with both hands.','Hike the bell back between your legs|Snap the hips forward|Let the bell float to chest height'],
['sl_rdl','Single-Leg Dumbbell RDL','hams','glutes','db','hinge','u','Dumbbell in one hand, standing on the opposite leg.','Hinge forward as the free leg lifts behind you|Keep hips square|Stand by driving the hip forward'],
['cable_pull_through','Cable Pull-Through','glutes','hams','cable','hinge','','Face away from a low pulley holding a rope between your legs.','Hinge back letting the rope pull through|Snap the hips forward to stand|Squeeze the glutes at the top'],
['back_ext','45 Degree Back Extension','hams','glutes,lowback','machine','hinge','','Hips just above the pad edge, ankles locked in.','Lower with a flat back|Rise until your body is in line|Squeeze glutes at the top'],
// ---------- Single leg
['bss','Bulgarian Split Squat','quads','glutes,adductors','db+bench','lunge','u','Rear foot on a bench, front foot far enough forward that you can sink straight down.','Lower until the back knee nearly touches the floor|Keep most weight on the front foot|Drive up through the front heel'],
['db_lunge','Dumbbell Walking Lunge','quads','glutes,adductors','db','lunge','u','Dumbbells at your sides, room to walk.','Take a long step and lower the back knee|Push through the front foot to step through|Keep the torso tall'],
['rev_lunge','Dumbbell Reverse Lunge','quads','glutes','db','lunge','u','Stand tall with dumbbells at your sides.','Step back and lower the back knee|Front shin stays fairly vertical|Return to standing'],
['split_squat','Dumbbell Split Squat','quads','glutes','db','lunge','u','Staggered stance, dumbbells at your sides.','Lower straight down|Back heel stays up|Drive up through the front foot'],
['smith_split','Smith Machine Split Squat','quads','glutes','smith','lunge','u','Bar on your back, staggered stance under the bar.','Sink down until the back knee nearly touches|Keep the front foot flat|Stand back up'],
['step_up','Dumbbell Step-Up','quads','glutes','db+bench','lunge','u','Box or bench at about knee height, dumbbells at your sides.','Place the whole foot on the box|Drive up without pushing off the back leg|Lower slowly'],
['bw_lunge','Bodyweight Lunge','quads','glutes','bw','lunge','u','Stand tall, hands on hips.','Step forward and lower|Keep the front knee over the foot|Push back to start'],
// ---------- Knee extension / flexion
['leg_ext','Leg Extension','quads','','machine','kext','','Knees lined up with the machine pivot, pad on the lower shin.','Extend to straight legs|Pause and squeeze|Lower slowly to a deep bend'],
['single_leg_ext','Single-Leg Extension','quads','','machine','kext','u','Same setup as the leg extension, one leg at a time.','Extend fully|Squeeze the quad|Control the lowering'],
['sissy_squat','Sissy Squat','quads','','bw','kext','','Hold a support, rise onto your toes.','Lean back as the knees travel forward|Lower as far as you control|Push back up through the quads'],
['reverse_nordic','Reverse Nordic','quads','','bw','kext','','Kneel upright with feet anchored or flat.','Lean back keeping hips straight|Go as far as you control|Pull back up with the quads'],
['lying_curl','Lying Leg Curl','hams','calves','machine','kflex','','Lie face down, knees just off the pad, pad above the heels.','Curl the heels toward your glutes|Keep the hips down|Lower slowly to straight legs'],
['seated_curl','Seated Leg Curl','hams','','machine','kflex','','Knees at the pivot, thigh pad locked down snugly.','Curl as far as possible|Pause briefly|Return to a full stretch'],
['standing_leg_curl','Standing Single-Leg Curl','hams','','machine','kflex','u','Knee at the pivot, pad on the lower calf.','Curl the heel up|Keep the hips still|Lower slowly'],
['nordic','Nordic Hamstring Curl','hams','','bw','kflex','','Kneel with ankles anchored under something sturdy.','Lower your body forward as slowly as possible|Keep hips extended|Catch yourself and push back up'],
['slider_curl','Sliding Leg Curl','hams','glutes','bw','kflex','','Lie on your back, heels on sliders or a towel, hips raised.','Pull the heels toward your glutes|Keep hips up|Slide back out slowly'],
// ---------- Glutes
['hip_thrust','Barbell Hip Thrust','glutes','hams','bb+bench','glute','','Upper back on a bench, bar padded over your hips, feet flat.','Drive the hips up until your torso is level|Tuck the chin and ribs down|Pause and squeeze at the top'],
['smith_hip_thrust','Smith Machine Hip Thrust','glutes','hams','smith+bench','glute','','Bench behind you, bar over the hips.','Push hips up to lockout|Squeeze the glutes|Lower under control'],
['mach_hip_thrust','Hip Thrust Machine','glutes','hams','machine','glute','','Back on the pad, belt across the hips.','Drive up through the heels|Hold the top|Lower slowly'],
['glute_bridge','Glute Bridge','glutes','hams','bw','glute','','Lie on your back, knees bent, feet flat.','Press the hips up|Squeeze at the top|Lower to the floor'],
['sl_hip_thrust','Single-Leg Hip Thrust','glutes','hams','bw+bench','glute','u','Upper back on a bench, one foot planted, the other knee raised.','Drive up through the planted heel|Keep hips level|Lower slowly'],
['cable_kickback_glute','Cable Glute Kickback','glutes','','cable','glute','u','Ankle strap on a low pulley, hold the frame for support.','Kick the leg back and up|Squeeze the glute|Avoid arching the low back'],
['hip_adduction','Hip Adduction Machine','adductors','','machine','adduct','','Sit with the pads on the inside of your knees.','Squeeze the legs together|Pause|Open slowly to a stretch'],
['copenhagen','Copenhagen Plank','adductors','obliques','bw+bench','adduct','tu','Side plank with the top leg on a bench, bottom leg free.','Lift the hips into line|Hold steady|Breathe'],
['hip_abduction','Hip Abduction Machine','abductors','glutes','machine','abduct','','Sit with the pads on the outside of your knees.','Push the legs apart|Pause|Return slowly'],
['band_abduction','Banded Hip Abduction','abductors','glutes','band','abduct','','Band just above the knees, seated or lying on your side.','Push the knees apart against the band|Hold briefly|Return with control'],
// ---------- Calves
['standing_calf','Standing Calf Raise','calves','','machine','calf','','Balls of the feet on the edge, shoulders under the pads.','Lower into a deep stretch and pause|Rise as high as you can|No bouncing'],
['seated_calf','Seated Calf Raise','calves','','machine','calf','','Knees under the pad, balls of the feet on the platform.','Drop the heels for a full stretch|Press up high|Pause at both ends'],
['leg_press_calf','Leg Press Calf Raise','calves','','machine','calf','','Balls of the feet on the bottom edge of the leg press platform.','Let the heels stretch back|Press through the big toe|Keep knees nearly straight'],
['smith_calf','Smith Machine Calf Raise','calves','','smith','calf','','Stand on a plate or step under the bar.','Lower into a stretch|Rise to the top|Control every rep'],
['db_calf','Single-Leg Dumbbell Calf Raise','calves','','db','calf','u','Stand on a step on one foot, dumbbell in the same-side hand.','Full stretch at the bottom|Rise high|Pause and lower slowly'],
['bw_calf','Bodyweight Calf Raise','calves','','bw','calf','','Stand on a step, hold something for balance.','Drop the heels|Rise onto the toes|Slow tempo'],
// ---------- Abs & core
['cable_crunch','Kneeling Cable Crunch','abs','','cable','abs','','Kneel below a high pulley holding the rope beside your head.','Curl the ribs toward the hips|Keep the hips still|Return to a stretch'],
['mach_crunch','Ab Crunch Machine','abs','','machine','abs','','Seat and pads adjusted so you crunch around the stomach.','Curl forward through the spine|Exhale hard|Return slowly'],
['hanging_leg_raise','Hanging Leg Raise','abs','','pullup','abs','','Hang from a bar with a firm grip.','Raise the legs by curling the pelvis up|Avoid swinging|Lower slowly'],
['hanging_knee_raise','Hanging Knee Raise','abs','','pullup','abs','','Hang from a bar, legs straight.','Pull the knees toward your chest|Tilt the pelvis up at the top|Lower under control'],
['crunch','Crunch','abs','','bw','abs','','Lie on your back, knees bent, hands at your temples.','Curl the shoulders off the floor|Keep the lower back down|Lower slowly'],
['decline_situp','Decline Sit-Up','abs','','bw+bench','abs','','Feet locked in on a decline bench.','Curl up to upright|Lower slowly|Add a plate to progress'],
['reverse_crunch','Reverse Crunch','abs','','bw','abs','','Lie on your back, knees bent at 90 degrees.','Curl the hips off the floor|Bring knees toward your chest|Lower slowly'],
['ab_wheel','Ab Wheel Rollout','abs','lats','bw','core','','Kneel holding the wheel under your shoulders.','Roll out while keeping the hips tucked|Go as far as you control|Pull back with the abs'],
['plank','Plank','abs','','bw','core','t','Forearms on the floor, body straight from head to heels.','Squeeze glutes and brace|Do not let the hips sag|Breathe steadily'],
['side_plank','Side Plank','obliques','','bw','core','tu','On one forearm, feet stacked, hips up.','Keep the body in a line|Push the floor away|Hold steady'],
['pallof','Pallof Press','obliques','abs','cable','core','u','Stand side-on to a mid-height pulley, handle at your chest.','Press the handle straight out|Resist the rotation|Return to the chest'],
['woodchop','Cable Woodchopper','obliques','abs','cable','core','u','Pulley high, stand side-on with both hands on the handle.','Pull diagonally across your body|Rotate through the trunk|Control the return'],
['dead_bug','Dead Bug','abs','','bw','core','','Lie on your back, arms up, hips and knees at 90 degrees.','Extend the opposite arm and leg|Keep the lower back flat|Alternate sides'],
// ---------- Carries & forearms
['farmer','Farmer\'s Carry','forearms','traps,abs','db','carry','t','Heavy dumbbells at your sides, stand tall.','Walk with short, quick steps|Shoulders down and back|Grip hard'],
['suitcase','Suitcase Carry','obliques','forearms','db','carry','tu','One heavy dumbbell in one hand.','Stay perfectly upright|Walk steadily|Switch sides'],
['wrist_curl','Dumbbell Wrist Curl','forearms','','db+bench','forearm','','Forearms on your thighs or a bench, palms up.','Let the dumbbell roll toward your fingers|Curl the wrist up|Lower slowly'],
['reverse_wrist','Reverse Wrist Curl','forearms','','db+bench','forearm','','Forearms supported, palms down.','Raise the back of the hand|Pause|Lower slowly'],
['dead_hang','Dead Hang','forearms','lats','pullup','forearm','t','Hang from a bar with straight arms.','Relax the shoulders into the stretch|Grip hard|Hold for time']
];

function buildExercises(rows) {
  const map = {};
  for (const r of rows) {
    const [id, name, primary, secondary, equip, pattern, flags, setup, cues] = r;
    map[id] = {
      id, name, primary, secondary: secondary ? secondary.split(',') : [],
      equip: equip.split('+'), load: equip.split('+')[0], pattern,
      uni: flags.includes('u'), timed: flags.includes('t'), assisted: flags.includes('a'),
      setup, cues: cues ? cues.split('|') : []
    };
  }
  return map;
}
const LIBRARY = buildExercises(EXERCISE_ROWS);
