// Recorded lines from Sanau and the child (voice session 9 Dec 2026), by exact on-screen text.
// sanau/child: text -> clip key in voice/. maa: clip key -> its Maa take. Generated; edit the cut list, not this file.
const VOICE_CLIPS = {
 "sanau": {
  "I want to play! Let us go to the games!": "sn_role_child",
  "Let us play and learn!": "sn_letsplay",
  "Ipa!": "sn_ipa",
  "The cow is thirsty! Give her steps to reach the water.": "sn_the_cow_is_thirsty_give_her_steps_to_reach_the_water",
  "Watch out for trees!": "sn_watch_out_for_trees",
  "Pole! A bug. Fix the code and run again.": "sn_pole_a_bug_fix_the_code_and_run_again",
  "The cow is still thirsty. Add more steps.": "sn_the_cow_is_still_thirsty_add_more_steps",
  "cows go to the river to drink.": "sn_cows_go_to_the_river_to_drink",
  "How many cows are in the boma now?": "sn_how_many_cows_are_in_the_boma_now",
  "Count the cows again.": "sn_count_the_cows_again",
  "Nabo": "sn_n1",
  "Stay with your child. Small things are not for the mouth.": "sn_u_stay_with_your_child_small_things_zgrpl",
  "Find the thing that starts with the letter": "sn_x_find_the_thing_that_starts_with_the_letter",
  "stones in a line.": "sn_x_stones_in_a_line",
  "Count your stones.": "sn_x_count_your_stones"
 },
 "child": {
  "Ipa!": "c_ipa",
  "The cow is thirsty! Give her steps to reach the water.": "c_the_cow_is_thirsty_give_her_steps_to_reach_the_water",
  "Your code worked! That is what programmers do!": "c_your_code_worked_that_is_what_programmers_do",
  "Which picture starts with the letter": "c_which_picture_starts_with_the_letter",
  "Yes!": "c_yes",
  "sun": "c_sun",
  "water": "c_water",
  "fire": "c_fire",
  "maize": "c_maize",
  "seven": "c_seven",
  "Nabo": "c_n1",
  "Again! Again!": "c_again_again",
  "Tap each one when you have it.": "c_x_tap_each_one_when_you_have_it",
  "Well done! Rest now, or play one more.": "c_x_well_done_rest_now_or_play_one_more",
  "a stone for the cow": "c_x_a_stone_for_the_cow",
  "Find the thing that starts with the letter": "c_x_find_the_thing_that_starts_with_the_letter",
  "Pick it up and show Mama!": "c_x_pick_it_up_and_show_mama"
 },
 "maa": {
  "sn_ipa": "sn_ipa",
  "c_ipa": "c_ipa",
  "sn_n1": "sn_n1",
  "c_n1": "c_n1"
 }
};
// A clip that fails to load is forgotten, so the phone voice takes over.
Object.defineProperty(VOICE_CLIPS, 'drop', { value(k) { for (const m of [this.sanau, this.child, this.maa]) for (const t in m) if (m[t] === k || t === k) delete m[t]; } });
