import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { BackHandler, Modal, Platform, Pressable, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView, initialWindowMetrics } from 'react-native-safe-area-context';
import { initialKitchen, ingredients, mealDetails, money, planDays, planGroceries, plannedDinners, preferencesOptions, quantity, recipes, recommendMeals, restoreKitchen, toggleItem } from './src/kitchen';
import Plan from './src/Plan';
import ProductLookup, { ProductImage } from './src/ProductLookup';
import { Button, Chip, Empty, Header, Icon, IconButton, IngredientRow, Label, PageTitle, RecipePhoto, Screen, SectionTitle, TabBar, colors, styles } from './src/ui';

const storageKey = 'forkcast:kitchen:v1';
const dateFormat = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
const pantryGroups = ['Produce', 'Fridge', 'Cupboard', 'Basics'];
const dietNames = { any: 'Any', vegetarian: 'Vegetarian', vegan: 'Plant-based', fish: 'Contains fish' };

function useKitchen() {
  const [kitchen, setKitchen] = useState(initialKitchen);
  const [ready, setReady] = useState(false);
  const [storageIssue, setStorageIssue] = useState(false);
  const write = useRef(Promise.resolve());

  useEffect(() => {
    let current = true;
    async function load() {
      try {
        const saved = await AsyncStorage.getItem(storageKey);
        if (current && saved) setKitchen(restoreKitchen(JSON.parse(saved)));
      } catch {
        if (current) setStorageIssue(true);
      } finally {
        if (current) setReady(true);
      }
    }
    load();
    return () => { current = false; };
  }, []);

  useEffect(() => {
    if (!ready) return;
    const value = JSON.stringify(kitchen);
    write.current = write.current.then(async () => {
      try {
        await AsyncStorage.setItem(storageKey, value);
        setStorageIssue(false);
      } catch {
        setStorageIssue(true);
      }
    });
  }, [kitchen, ready]);

  return { kitchen, setKitchen, ready, storageIssue };
}

function Fact({ icon, value, label }) {
  return <View style={sheet.fact}>
    <Icon name={icon} size={17} />
    <Text style={sheet.factValue}>{value}</Text>
    <Text style={sheet.factLabel}>{label}</Text>
  </View>;
}

function Tonight({ meal, matches, preferences, openSettings, openRecipe, nextMeal }) {
  return <Screen style={sheet.tonightScreen}>
    <View style={sheet.pageHeading}>
      <PageTitle>Tonight</PageTitle>
      <Label>{dateFormat.format(new Date())}</Label>
    </View>
    <Pressable accessibilityRole="button" accessibilityLabel={`Tonight’s settings, ${preferences.minutes} minutes, ${preferences.servings} servings, ${money(preferences.budget)} budget`}
      onPress={openSettings} style={({ pressed }) => [sheet.conditions, pressed && styles.pressed]}>
      <View style={sheet.conditionIcon}><Icon name="options-outline" size={20} /></View>
      <View style={sheet.flexText}>
        <Text style={sheet.conditionTitle}>Tonight’s settings</Text>
        <Text style={sheet.smallText}>{preferences.minutes} min · {preferences.servings} {preferences.servings === 1 ? 'serving' : 'servings'} · {money(preferences.budget)} budget</Text>
      </View>
      <Icon name="chevron-forward" size={17} />
    </Pressable>
    {meal ? <View style={sheet.mealCard}>
      <RecipePhoto meal={meal} />
      <View style={sheet.mealHeader}>
        <Label style={sheet.recommendationLabel}>{meal.cuisine} · {meal.method}</Label>
        <PageTitle style={sheet.mealTitle}>{meal.name}</PageTitle>
        <Text style={sheet.bodyText}>{meal.description}</Text>
      </View>
      <View style={sheet.facts}>
        <Fact icon="time-outline" value={`${meal.minutes} min`} label="Total time" />
        <Fact icon="file-tray-outline" value={`${meal.items.length - meal.missing.length} of ${meal.items.length}`} label="In your pantry" />
        <Fact icon="basket-outline" value={money(meal.estimate)} label="To buy · est." />
      </View>
      <View style={sheet.mealActions}>
        <Button label="View recipe" icon="arrow-forward" onPress={openRecipe} testID="open-recipe" />
        {matches.length > 1 && <Button label="Try another dinner" icon="swap-horizontal-outline" variant="secondary" onPress={nextMeal} />}
      </View>
    </View> : <Empty icon="restaurant-outline" title="No dinner fits yet"
      action={<Button label="Adjust tonight’s settings" onPress={openSettings} />}>
      Try more time, a higher shopping budget, or an ingredient you already have in Pantry.
    </Empty>}
  </Screen>;
}

function Pantry({ pantry, products, toggle, openLookup, forgetProduct }) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const searchText = search.trim().toLowerCase();
  const entries = Object.entries(ingredients).filter(([id, item]) =>
    (filter === 'all' || pantry.includes(id)) && item.name.toLowerCase().includes(searchText));
  const foundProducts = products.filter(item => `${item.name} ${item.brand}`.toLowerCase().includes(searchText));

  return <Screen>
    <View style={sheet.titleGroup}>
      <PageTitle>Pantry</PageTitle>
      <Text style={sheet.bodyText}>Mark what’s in your kitchen so tonight’s pick uses it.</Text>
    </View>
    <Button label="Look up a barcode" icon="barcode-outline" onPress={openLookup} />
    <View style={sheet.search}>
      <Icon name="search-outline" />
      <TextInput value={search} onChangeText={setSearch} placeholder="Find an ingredient" accessibilityLabel="Find an ingredient"
        placeholderTextColor={colors.muted} autoCapitalize="none" autoCorrect={false} returnKeyType="search" style={sheet.searchInput} />
      {search.length > 0 && <IconButton label="Clear ingredient search" name="close" onPress={() => setSearch('')} />}
    </View>
    <View style={sheet.chips}>
      <Chip label="All ingredients" selected={filter === 'all'} onPress={() => setFilter('all')} />
      <Chip label={`On hand · ${pantry.length}`} selected={filter === 'on-hand'} onPress={() => setFilter('on-hand')} />
    </View>
    {foundProducts.length > 0 && <View style={sheet.sectionGroup}>
      <SectionTitle>Saved products</SectionTitle>
      {foundProducts.map(product => <View key={product.code} style={sheet.savedProduct}>
        <ProductImage product={product} />
        <View style={sheet.flexText}>
          <Text style={sheet.conditionTitle}>{product.name}</Text>
          {product.brand ? <Text style={sheet.smallText}>{product.brand}</Text> : null}
          {product.ingredientId && <Text style={sheet.smallText}>Tracked as {ingredients[product.ingredientId].name}</Text>}
          <Text style={sheet.smallText}>Open Food Facts</Text>
        </View>
        <IconButton label={`Forget ${product.name} details`} name="close" onPress={() => forgetProduct(product.code)} />
      </View>)}
    </View>}
    {entries.length ? pantryGroups.map(group => {
      const items = entries.filter(([, item]) => item.group === group);
      if (!items.length) return null;
      const count = items.filter(([id]) => pantry.includes(id)).length;
      return <View key={group} style={sheet.sectionGroup}>
        <View style={sheet.sectionHeading}><SectionTitle>{group}</SectionTitle><Text style={sheet.smallText}>{count} on hand</Text></View>
        <View style={sheet.list}>
          {items.map(([id, item]) => <IngredientRow key={id} item={item} checked={pantry.includes(id)} onPress={() => toggle(id)} />)}
        </View>
      </View>;
    }) : !foundProducts.length && <Empty icon="search-outline" title="No ingredients found">Try a shorter search or choose All ingredients.</Empty>}
  </Screen>;
}

function Shopping({ meal, checked, toggle, stock, openTonight, scope, onScopeChange, hasPlan }) {
  const [shareStatus, setShareStatus] = useState('');
  const missing = meal?.missing ?? [];
  const pickedUp = missing.filter(item => checked.includes(item.id));
  const onHand = meal?.items.filter(item => item.onHand) ?? [];
  const remaining = missing.filter(item => !checked.includes(item.id)).reduce((total, item) => total + item.cents, 0);
  const needed = missing.filter(item => !checked.includes(item.id));

  async function shareList() {
    const message = [`Rusk grocery list · ${meal.name}`, ...needed.map(item => `• ${quantity(item)} ${ingredients[item.id].name}`)].join('\n');
    try {
      if (Platform.OS !== 'web') await Share.share({ message });
      else if (navigator.share) await navigator.share({ title: 'Rusk grocery list', text: message });
      else {
        await navigator.clipboard.writeText(message);
        setShareStatus('Grocery list copied.');
      }
    } catch (error) {
      if (error.name !== 'AbortError') setShareStatus('Couldn’t share the list. Try again.');
    }
  }

  return <Screen>
    <View style={sheet.titleGroup}>
      <PageTitle>Shopping</PageTitle>
      {meal && <Text style={sheet.bodyText}>{meal.name}</Text>}
    </View>
    {hasPlan && <View style={sheet.chips}>
      <Chip label="Tonight’s list" selected={scope === 'tonight'} onPress={() => onScopeChange('tonight')} />
      <Chip label="Three-night plan" selected={scope === 'plan'} onPress={() => onScopeChange('plan')} />
    </View>}
    {meal ? <>
      <View style={sheet.shoppingTotal}>
        <View><Label style={sheet.onDarkMuted}>Remaining estimate</Label><Text style={sheet.totalValue}>{money(remaining)}</Text></View>
        <View style={sheet.shopProgress}>
          <Icon name="basket-outline" color={colors.paper} size={22} />
          <Text style={sheet.shopProgressText}>{pickedUp.length} of {missing.length} picked up</Text>
        </View>
      </View>
      {missing.length ? <View style={sheet.sectionGroup}>
        <SectionTitle>Pick up</SectionTitle>
        <View style={sheet.list}>
          {missing.map(item => <IngredientRow key={item.id} item={ingredients[item.id]} detail={quantity(item)}
            trailing={money(item.cents)} checked={checked.includes(item.id)} onPress={() => toggle(item.id)} />)}
        </View>
        <Button label={pickedUp.length ? `Move ${pickedUp.length} to pantry` : 'Move checked items to pantry'}
          icon="file-tray-outline" onPress={() => stock(pickedUp.map(item => item.id))} disabled={!pickedUp.length} />
      </View> : <Empty icon="checkmark-circle-outline" title="Your kitchen has it covered">Everything for this recipe is on hand.</Empty>}
      {needed.length > 0 && <Button label="Share grocery list" icon="share-outline" variant="secondary" onPress={shareList} />}
      {shareStatus ? <Text accessibilityLiveRegion="polite" style={sheet.smallText}>{shareStatus}</Text> : null}
      {onHand.length > 0 && <View style={sheet.sectionGroup}>
        <SectionTitle>Already at home</SectionTitle>
        <View style={sheet.list}>
          {onHand.map(item => <IngredientRow key={item.id} item={ingredients[item.id]} trailing={quantity(item)} />)}
        </View>
      </View>}
      <Text style={sheet.smallText}>Estimates use sample prices for the quantities in this recipe.</Text>
    </> : <Empty icon="basket-outline" title="Choose a dinner first"
      action={<Button label="Back to Tonight" onPress={openTonight} />}>
      Your shopping list is based on tonight’s recipe and the ingredients you have.
    </Empty>}
  </Screen>;
}

function Recipe({ meal, servings, openCooking, openShopping }) {
  return <Screen>
    <RecipePhoto meal={meal} compact />
    <View style={sheet.titleGroup}>
      <Label>{meal.cuisine} · {meal.method}</Label>
      <PageTitle style={sheet.recipeTitle}>{meal.name}</PageTitle>
      <Text style={sheet.bodyText}>{meal.description}</Text>
    </View>
    <View style={sheet.facts}>
      <Fact icon="time-outline" value={`${meal.minutes} min`} label="Total time" />
      <Fact icon="people-outline" value={servings} label={servings === 1 ? 'Serving' : 'Servings'} />
      <Fact icon="leaf-outline" value={dietNames[meal.diet]} label="Diet" />
    </View>
    <Button label="Start cooking" icon="play-outline" onPress={openCooking} testID="start-cooking" />
    <View style={sheet.sectionGroup}>
      <View style={sheet.sectionHeading}>
        <SectionTitle>Ingredients</SectionTitle>
        <Text style={sheet.smallText}>{meal.missing.length ? `${meal.missing.length} to pick up` : 'All on hand'}</Text>
      </View>
      <View style={sheet.list}>
        {meal.items.map(item => <IngredientRow key={item.id} item={ingredients[item.id]}
          detail={item.onHand ? 'On hand' : 'To pick up'} trailing={quantity(item)} />)}
      </View>
      {meal.missing.length > 0 && <Button label="Open shopping list" icon="basket-outline" variant="secondary" onPress={openShopping} />}
    </View>
    <View style={sheet.sectionGroup}>
      <SectionTitle>Method</SectionTitle>
      <View style={sheet.list}>
        {meal.steps.map((step, index) => <View key={step.title} style={sheet.methodRow}>
          <Text style={sheet.methodNumber}>{index + 1}</Text>
          <View style={sheet.flexText}>
            <Text style={sheet.conditionTitle}>{step.title}</Text>
            <Text style={sheet.bodyText}>{step.detail}</Text>
          </View>
        </View>)}
      </View>
    </View>
  </Screen>;
}

function StepTimer({ minutes }) {
  const initial = minutes * 60;
  const [remaining, setRemaining] = useState(initial);
  const [endsAt, setEndsAt] = useState(null);
  useEffect(() => {
    if (endsAt === null) return;
    const timer = setInterval(() => {
      const next = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setRemaining(next);
      if (next === 0) setEndsAt(null);
    }, 250);
    return () => clearInterval(timer);
  }, [endsAt]);

  function toggleTimer() {
    if (endsAt !== null) {
      setRemaining(Math.max(0, Math.ceil((endsAt - Date.now()) / 1000)));
      setEndsAt(null);
    } else {
      const seconds = remaining || initial;
      setRemaining(seconds);
      setEndsAt(Date.now() + seconds * 1000);
    }
  }

  return <View style={sheet.timer}>
    <View style={sheet.stepHeading}>
      <View style={sheet.flexText}><Label>{remaining === 0 ? 'Time is up' : 'Step timer'}</Label>
        <Text style={sheet.timerValue}>{Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, '0')}</Text>
      </View>
      <View style={sheet.timerButtons}>
        {remaining !== initial && <IconButton name="refresh-outline" label="Reset timer" onPress={() => { setEndsAt(null); setRemaining(initial); }} />}
        <Button label={endsAt !== null ? 'Pause' : remaining > 0 && remaining < initial ? 'Resume' : 'Start'} onPress={toggleTimer} />
      </View>
    </View>
  </View>;
}

function Cooking({ meal, finish }) {
  const [index, setIndex] = useState(0);
  const [done, setDone] = useState(false);
  const step = meal.steps[index];
  if (done) return <Screen>
    <Empty title="Dinner is ready" icon="checkmark-circle-outline" action={<Button label="Back to Tonight" onPress={finish} />}>
      You finished {meal.name.toLowerCase()}.
    </Empty>
  </Screen>;

  return <Screen>
    <View style={sheet.titleGroup}>
      <Label>Step {index + 1} of {meal.steps.length}</Label>
      <View accessibilityRole="progressbar" accessibilityLabel="Cooking progress" accessibilityValue={{ now: index + 1, min: 0, max: meal.steps.length }} style={sheet.progress}>
        {meal.steps.map((item, position) => <View key={item.title} style={[sheet.progressDot, position <= index && sheet.progressDone]} />)}
      </View>
    </View>
    <View style={sheet.stepCard}>
      <Label>{meal.name}</Label>
      <PageTitle style={sheet.recipeTitle}>{step.title}</PageTitle>
      <Text style={sheet.stepDetail}>{step.detail}</Text>
    </View>
    <StepTimer key={step.title} minutes={step.minutes} />
    <View style={sheet.stepActions}>
      {index > 0 && <View style={sheet.flexAction}><Button label="Previous" variant="secondary" onPress={() => setIndex(index - 1)} /></View>}
      <View style={sheet.flexAction}>
        <Button label={index === meal.steps.length - 1 ? 'Finish cooking' : 'Next step'} icon="arrow-forward"
          onPress={() => index === meal.steps.length - 1 ? setDone(true) : setIndex(index + 1)} />
      </View>
    </View>
  </Screen>;
}

function Preferences({ preferences, close, save }) {
  const [draft, setDraft] = useState(preferences);
  const groups = [
    { key: 'minutes', title: 'Time to cook', label: value => `${value} min` },
    { key: 'effort', title: 'Effort', label: value => value === 'easy' ? 'Easy prep' : 'Any effort' },
    { key: 'budget', title: 'Shopping budget', label: value => money(value) },
    { key: 'diet', title: 'Diet', label: value => dietNames[value] },
    { key: 'servings', title: 'Servings', label: value => String(value) },
  ];
  return <Modal animationType="slide" presentationStyle="fullScreen" onRequestClose={close}>
    <SafeAreaProvider>
      <SafeAreaView style={styles.root}>
        <View style={styles.app}>
          <Header title="Dinner preferences" back={close} />
          <Screen>
            <PageTitle style={sheet.recipeTitle}>Tonight’s settings</PageTitle>
            {groups.map(({ key, title, label }) => <View style={sheet.preferenceGroup} key={key}>
              <SectionTitle>{title}</SectionTitle>
              <View style={sheet.chips}>
                {preferencesOptions[key].map(value => <Chip key={value} label={label(value)} selected={draft[key] === value}
                  onPress={() => setDraft(previous => ({ ...previous, [key]: value }))} />)}
              </View>
            </View>)}
            <Text style={sheet.smallText}>The budget applies to ingredients you need to buy. Costs use sample prices.</Text>
            <Button label="Find my dinner" icon="arrow-forward" onPress={() => save(draft)} testID="save-preferences" />
          </Screen>
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  </Modal>;
}

function Rusk() {
  const { kitchen, setKitchen, ready, storageIssue } = useKitchen();
  const [tab, setTab] = useState('tonight');
  const [settings, setSettings] = useState(false);
  const [recipeView, setRecipeView] = useState(null);
  const [cooking, setCooking] = useState(false);
  const [lookupOpen, setLookupOpen] = useState(false);
  const [shoppingScope, setShoppingScope] = useState('tonight');
  const matches = recommendMeals(kitchen.pantry, kitchen.preferences);
  const meal = matches.find(candidate => candidate.id === kitchen.selectedId) ?? matches[0];
  const dinners = plannedDinners(planDays(), kitchen.plan, kitchen.pantry);
  const groceries = planGroceries(dinners);
  const hasPlan = dinners.some(day => day.meal);
  const isPlanList = shoppingScope === 'plan' && hasPlan;
  const list = isPlanList ? groceries : meal;
  const checked = isPlanList ? kitchen.planChecked : kitchen.checked[meal?.id] ?? [];
  const shoppingCount = list?.missing.filter(item => !checked.includes(item.id)).length ?? 0;
  const shownRecipe = recipes.find(recipe => recipe.id === recipeView?.id);
  const shownMeal = shownRecipe && mealDetails(shownRecipe, kitchen.pantry, recipeView.servings);

  useEffect(() => {
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      if (cooking) { setCooking(false); return true; }
      if (recipeView) { setRecipeView(null); return true; }
      if (lookupOpen) { setLookupOpen(false); return true; }
      if (tab !== 'tonight') { setTab('tonight'); return true; }
      return false;
    });
    return () => listener.remove();
  }, [cooking, recipeView, lookupOpen, tab]);

  function nextMeal() {
    const next = matches[(matches.indexOf(meal) + 1) % matches.length];
    setKitchen(previous => ({ ...previous, selectedId: next.id }));
  }

  function togglePantry(id) {
    setKitchen(previous => ({ ...previous, pantry: toggleItem(previous.pantry, id) }));
  }

  function toggleShopping(id) {
    if (isPlanList) {
      setKitchen(previous => ({ ...previous, planChecked: toggleItem(previous.planChecked, id) }));
      return;
    }
    setKitchen(previous => ({ ...previous, checked: { ...previous.checked, [meal.id]: toggleItem(previous.checked[meal.id] ?? [], id) } }));
  }

  function stockItems(ids) {
    setKitchen(previous => {
      const pantry = [...new Set([...previous.pantry, ...ids])];
      if (isPlanList) return { ...previous, pantry, planChecked: previous.planChecked.filter(id => !ids.includes(id)) };
      return { ...previous, pantry, selectedId: meal.id,
        checked: { ...previous.checked, [meal.id]: (previous.checked[meal.id] ?? []).filter(id => !ids.includes(id)) } };
    });
  }

  function saveProduct(product) {
    setKitchen(previous => ({
      ...previous,
      pantry: product.ingredientId ? [...new Set([...previous.pantry, product.ingredientId])] : previous.pantry,
      products: [product, ...previous.products.filter(item => item.code !== product.code)],
    }));
    setLookupOpen(false);
  }

  function forgetProduct(code) {
    setKitchen(previous => ({ ...previous, products: previous.products.filter(product => product.code !== code) }));
  }

  function assignDinner(key, recipeId) {
    setKitchen(previous => ({ ...previous, planChecked: [], plan: { ...previous.plan, [key]: { recipeId, servings: previous.preferences.servings } } }));
  }

  function removeDinner(key) {
    setKitchen(previous => {
      const plan = { ...previous.plan };
      delete plan[key];
      return { ...previous, plan, planChecked: [] };
    });
  }

  function fillPlan() {
    setKitchen(previous => {
      const days = planDays();
      const plan = Object.fromEntries(days.filter(day => previous.plan[day.key]).map(day => [day.key, previous.plan[day.key]]));
      const assigned = new Set(Object.values(plan).map(entry => entry.recipeId));
      const candidates = recommendMeals(previous.pantry, previous.preferences).filter(recipe => !assigned.has(recipe.id));
      for (const day of days) {
        if (plan[day.key] || !candidates.length) continue;
        plan[day.key] = { recipeId: candidates.shift().id, servings: previous.preferences.servings };
      }
      return { ...previous, plan, planChecked: [] };
    });
  }

  function saveSettings(preferences) {
    setKitchen(previous => ({ ...previous, preferences, selectedId: null }));
    setSettings(false);
    setTab('tonight');
  }

  function backFromRecipe() {
    if (cooking) setCooking(false);
    else setRecipeView(null);
  }

  function viewRecipe(id, servings = kitchen.preferences.servings, fromPlan = false) {
    setRecipeView({ id, servings, fromPlan });
  }

  const openSettings = () => setSettings(true);
  function finishCooking() {
    setCooking(false);
    setRecipeView(null);
    setTab('tonight');
  }

  function openShopping() {
    setShoppingScope(recipeView?.fromPlan ? 'plan' : 'tonight');
    setRecipeView(null);
    setTab('shopping');
  }

  let content;
  if (!ready) {
    content = <View style={sheet.loading}><Text style={sheet.bodyText}>Opening your kitchen…</Text></View>;
  } else if (lookupOpen) {
    content = <ProductLookup onSave={saveProduct} />;
  } else if (shownMeal && cooking) {
    content = <Cooking meal={shownMeal} finish={finishCooking} />;
  } else if (shownMeal) {
    content = <Recipe meal={shownMeal} servings={recipeView.servings} openCooking={() => setCooking(true)} openShopping={openShopping} />;
  } else if (tab === 'plan') {
    content = <Plan dinners={dinners} groceries={groceries} matches={matches} preferences={kitchen.preferences} pantry={kitchen.pantry} fill={fillPlan}
      assign={assignDinner} remove={removeDinner} viewRecipe={viewRecipe} openSettings={openSettings}
      openList={() => { setShoppingScope('plan'); setTab('shopping'); }} />;
  } else if (tab === 'pantry') {
    content = <Pantry pantry={kitchen.pantry} products={kitchen.products} toggle={togglePantry} openLookup={() => setLookupOpen(true)} forgetProduct={forgetProduct} />;
  } else if (tab === 'shopping') {
    content = <Shopping key={isPlanList ? 'plan' : 'tonight'} meal={list} hasPlan={hasPlan} scope={isPlanList ? 'plan' : 'tonight'}
      onScopeChange={setShoppingScope} checked={checked} toggle={toggleShopping} stock={stockItems} openTonight={() => setTab('tonight')} />;
  } else {
    content = <Tonight meal={meal} matches={matches} preferences={kitchen.preferences} openSettings={openSettings}
      openRecipe={() => viewRecipe(meal.id)} nextMeal={nextMeal} />;
  }

  const fullScreen = Boolean(shownMeal || lookupOpen);
  return <SafeAreaView edges={fullScreen ? ['top', 'right', 'bottom', 'left'] : ['top', 'right', 'left']} style={styles.root}>
    <StatusBar style="dark" />
    <View style={styles.app}>
      {lookupOpen ? <Header title="Product lookup" back={() => setLookupOpen(false)} />
        : shownMeal ? <Header title={cooking ? 'Cook mode' : 'Recipe'} back={backFromRecipe} />
        : <Header action={<IconButton name="options-outline" label="Open dinner preferences" onPress={openSettings} />} />}
      {storageIssue && <Text accessibilityRole="alert" style={sheet.storageMessage}>Rusk couldn’t save changes on this device.</Text>}
      {content}
      {ready && !fullScreen && <TabBar selected={tab} onChange={setTab} shoppingCount={shoppingCount} />}
      {settings && <Preferences preferences={kitchen.preferences} close={() => setSettings(false)} save={saveSettings} />}
    </View>
  </SafeAreaView>;
}

export default function App() {
  return <SafeAreaProvider initialMetrics={initialWindowMetrics}><Rusk /></SafeAreaProvider>;
}

const sheet = StyleSheet.create({
  tonightScreen: { gap: 13, paddingTop: 14, paddingBottom: 20 },
  pageHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' },
  titleGroup: { gap: 4 },
  mealCard: { padding: 11, borderRadius: 23, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.paper, gap: 12 },
  mealHeader: { gap: 4, paddingHorizontal: 3 },
  recommendationLabel: { color: colors.tomato, letterSpacing: 1.05 },
  mealTitle: { fontSize: 32, lineHeight: 37, letterSpacing: -1.15 },
  recipeTitle: { fontSize: 37, lineHeight: 43, letterSpacing: -1.25 },
  bodyText: { color: colors.muted, fontSize: 14, lineHeight: 21 },
  smallText: { color: colors.muted, fontSize: 12, lineHeight: 17 },
  conditions: { borderRadius: 16, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.mist, flexDirection: 'row', alignItems: 'center', gap: 11, minHeight: 60, paddingVertical: 8, paddingHorizontal: 11 },
  conditionIcon: { width: 34, height: 34, borderRadius: 11, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center' },
  conditionTitle: { color: colors.ink, fontSize: 14, fontWeight: '700', lineHeight: 20 },
  flexText: { flex: 1 },
  facts: { flexDirection: 'row', justifyContent: 'space-around', gap: 4, borderWidth: 1, borderColor: colors.line, borderRadius: 16, paddingVertical: 10, paddingHorizontal: 5, backgroundColor: colors.canvas },
  fact: { alignItems: 'center', flex: 1, gap: 3 },
  factValue: { color: colors.ink, fontSize: 14, fontWeight: '700', textAlign: 'center', lineHeight: 19 },
  factLabel: { color: colors.muted, fontSize: 10, textAlign: 'center', lineHeight: 14 },
  mealActions: { gap: 7 },
  sectionGroup: { gap: 10 },
  sectionHeading: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: 5 },
  list: { backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line, borderRadius: 17, overflow: 'hidden' },
  savedProduct: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 9, borderRadius: 15, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.paper },
  search: { flexDirection: 'row', alignItems: 'center', gap: 9, minHeight: 49, borderWidth: 1, borderColor: colors.line, borderRadius: 14, backgroundColor: colors.paper, paddingHorizontal: 12 },
  searchInput: { minHeight: 46, flex: 1, fontSize: 15, color: colors.ink, paddingVertical: 7 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  shoppingTotal: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, backgroundColor: colors.forest, padding: 19, borderRadius: 20 },
  onDarkMuted: { color: '#D5E4D5' },
  totalValue: { fontSize: 34, lineHeight: 40, color: colors.paper, fontWeight: '700', fontVariant: ['tabular-nums'], marginTop: 2 },
  shopProgress: { gap: 6, alignItems: 'flex-end' },
  shopProgressText: { fontSize: 12, lineHeight: 17, fontWeight: '600', color: colors.paper },
  methodRow: { flexDirection: 'row', gap: 11, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line, paddingHorizontal: 13, paddingVertical: 14 },
  methodNumber: { width: 24, height: 24, lineHeight: 24, borderRadius: 8, overflow: 'hidden', textAlign: 'center', color: colors.forest, backgroundColor: colors.mist, fontWeight: '700', fontSize: 12 },
  progress: { flexDirection: 'row', gap: 5, marginTop: 6 },
  progressDot: { height: 5, flex: 1, borderRadius: 4, backgroundColor: colors.line },
  progressDone: { backgroundColor: colors.forest },
  stepCard: { padding: 20, gap: 10, borderRadius: 22, backgroundColor: colors.blush },
  stepDetail: { fontSize: 17, lineHeight: 27, color: colors.ink },
  timer: { padding: 14, borderRadius: 17, backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line },
  stepHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 9 },
  timerValue: { fontSize: 31, color: colors.ink, fontVariant: ['tabular-nums'], fontWeight: '700', lineHeight: 37 },
  timerButtons: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  stepActions: { flexDirection: 'row', gap: 8 },
  flexAction: { flex: 1 },
  preferenceGroup: { gap: 8, paddingBottom: 13, borderBottomWidth: 1, borderBottomColor: colors.line },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  storageMessage: { color: colors.tomato, marginHorizontal: 22, marginTop: 8, fontSize: 12 },
});
