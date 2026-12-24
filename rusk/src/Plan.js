import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { mealDetails, money, recipes } from './kitchen';
import { Button, Chip, Empty, Icon, IconButton, Label, PageTitle, RecipePhoto, Screen, colors, styles } from './ui';

const dateFormat = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

function MealTile({ meal, subtitle, label, onPress }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
    style={({ pressed }) => [sheet.meal, pressed && styles.pressed]}>
    <View style={sheet.photo}><RecipePhoto meal={meal} compact /></View>
    <View style={sheet.mealCopy}>
      <Text style={sheet.mealName}>{meal.name}</Text>
      <Text style={sheet.description}>{subtitle}</Text>
    </View>
    <Icon name="chevron-forward" size={17} />
  </Pressable>;
}

export default function Plan({ dinners, groceries, matches, pantry, preferences, fill, assign, remove, viewRecipe, openList, openSettings }) {
  const [editingKey, setEditingKey] = useState(null);
  const [allRecipes, setAllRecipes] = useState(false);
  const editing = dinners.find(day => day.key === editingKey);
  const filled = dinners.filter(day => day.meal).length;
  const estimate = groceries.missing.reduce((sum, item) => sum + item.cents, 0);
  const assigned = new Set(dinners.map(day => day.meal?.id));
  const canFill = filled < dinners.length && matches.some(meal => !assigned.has(meal.id));

  function edit(date) {
    setEditingKey(date);
    setAllRecipes(false);
  }

  if (editing) {
    const choices = allRecipes ? recipes.map(recipe => mealDetails(recipe, pantry, preferences.servings)) : matches;
    return <Screen key="recipe-picker">
      <View style={sheet.head}>
        <View style={sheet.mealCopy}><Label>{dateFormat.format(editing.date)}</Label><PageTitle>Pick dinner</PageTitle></View>
        <IconButton label="Back to plan" name="close" onPress={() => setEditingKey(null)} />
      </View>
      <View style={sheet.chips}>
        <Chip label="Fits my settings" selected={!allRecipes} onPress={() => setAllRecipes(false)} />
        <Chip label="All recipes" selected={allRecipes} onPress={() => setAllRecipes(true)} />
      </View>
      {choices.length === 0 ? <Empty title="No dinner fits your settings" icon="restaurant-outline"
        action={<Button label="Browse all recipes" onPress={() => setAllRecipes(true)} />}>
        Choose a recipe to plan it yourself.
      </Empty> : <View style={sheet.choices}>
        {choices.map(meal => <MealTile key={meal.id} meal={meal}
          subtitle={`${meal.minutes} min · ${meal.missing.length} to pick up · ${money(meal.estimate)} est.`}
          label={`Plan ${meal.name}`} onPress={() => { assign(editing.key, meal.id); setEditingKey(null); }} />)}
      </View>}
    </Screen>;
  }

  return <Screen key="dinner-plan">
    <View style={sheet.mealCopy}>
      <PageTitle>Plan</PageTitle>
      <Text style={sheet.description}>Three nights, one grocery list.</Text>
    </View>
    <View style={sheet.summary}>
      <View style={sheet.mealCopy}>
        <Label>Dinners planned</Label><Text style={sheet.total}>{filled} / {dinners.length}</Text>
      </View>
      <View style={sheet.mealCopy}>
        <Label>To buy · estimate</Label><Text style={sheet.total}>{money(estimate)}</Text>
      </View>
    </View>
    {canFill && <Button label="Fill empty nights" icon="calendar-outline" onPress={fill} />}
    {!canFill && !filled && <Button label="Adjust dinner settings" onPress={openSettings} />}
    {filled > 0 && <Button label="Open plan groceries" icon="basket-outline" onPress={openList} />}
    <View style={sheet.choices}>
      {dinners.map(({ key, date, meal, servings }) => <View key={key} style={sheet.day}>
        <View style={sheet.head}>
          <Label>{dateFormat.format(date)}</Label>
          {meal && <View style={sheet.dayActions}>
            <Pressable accessibilityRole="button" accessibilityLabel={`Swap dinner for ${dateFormat.format(date)}`} onPress={() => edit(key)}
              style={({ pressed }) => [sheet.swapButton, pressed && styles.pressed]}><Text style={sheet.swapText}>Swap</Text></Pressable>
            <IconButton label={`Remove dinner for ${dateFormat.format(date)}`} name="close" onPress={() => remove(key)} />
          </View>}
        </View>
        {meal ? <MealTile meal={meal} subtitle={`${servings} ${servings === 1 ? 'serving' : 'servings'} · ${meal.minutes} min`}
          label={`Open ${meal.name} recipe`} onPress={() => viewRecipe(meal.id, servings, true)} />
          : <Button label={`Choose dinner for ${dateFormat.format(date)}`} icon="add" variant="secondary" onPress={() => edit(key)} />}
      </View>)}
    </View>
  </Screen>;
}

const sheet = StyleSheet.create({
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  meal: { minHeight: 74, flexDirection: 'row', alignItems: 'center', gap: 11, padding: 9, borderRadius: 14, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.paper },
  mealCopy: { flex: 1, gap: 4 },
  mealName: { color: colors.ink, fontSize: 15, lineHeight: 20, fontWeight: '700' },
  photo: { width: 83, justifyContent: 'center' },
  description: { color: colors.muted, fontSize: 13, lineHeight: 18 },
  chips: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  choices: { gap: 10 },
  summary: { padding: 16, gap: 10, flexDirection: 'row', borderRadius: 16, backgroundColor: colors.mist },
  total: { color: colors.ink, fontSize: 25, lineHeight: 32, fontVariant: ['tabular-nums'], fontWeight: '700' },
  day: { gap: 4, borderWidth: 1, borderColor: colors.line, borderRadius: 17, backgroundColor: colors.paper, padding: 9 },
  dayActions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  swapButton: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
  swapText: { color: colors.forest, fontSize: 13, fontWeight: '700' },
});
