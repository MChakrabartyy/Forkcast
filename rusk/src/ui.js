import Ionicons from '@expo/vector-icons/Ionicons';
import { Image, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export const colors = {
  canvas: '#F8F5EA', paper: '#FFFDF6', ink: '#1E3127', muted: '#526357', line: '#DDDCCE',
  forest: '#264936', mist: '#E7EEE0', tomato: '#A43F32', blush: '#F4E0D8', gold: '#EAC87E',
};

const serif = Platform.OS === 'android' ? 'serif' : 'Georgia';
export const tone = {
  herb: { background: '#DFE9DC', foreground: '#34563D' },
  grain: { background: '#EEE6D6', foreground: '#67533D' },
  citrus: { background: '#F4E9C7', foreground: '#685020' },
  tomato: { background: '#F2DED8', foreground: '#94483C' },
};

const recipeImages = {
  'lemony-chickpea-toast': require('../assets/lemony-chickpea-toast.jpg'),
  'tomato-egg-skillet': require('../assets/tomato-egg-skillet.jpg'),
  'caprese-bowl': require('../assets/caprese-bowl.jpg'),
  'sesame-miso-noodles': require('../assets/sesame-miso-noodles.jpg'),
  'white-bean-soup': require('../assets/white-bean-soup.jpg'),
  'mushroom-risotto': require('../assets/mushroom-risotto.jpg'),
  'lemon-tuna-pasta': require('../assets/lemon-tuna-pasta.jpg'),
};

export function Icon({ name, size = 19, color = colors.forest }) {
  return <Ionicons name={name} size={size} color={color} accessible={false} />;
}

export function IconButton({ label, name, onPress }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
      style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}>
      <Icon name={name} size={21} />
    </Pressable>
  );
}

export function Button({ label, icon, variant = 'primary', onPress, disabled = false, testID }) {
  const primary = variant === 'primary';
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }}
      testID={testID} style={({ pressed }) => [styles.button, styles[variant], disabled && styles.disabled, pressed && styles.pressed]}>
      <Text style={[styles.buttonLabel, primary && styles.onForest]}>{label}</Text>
      {icon && <Icon name={icon} size={19} color={primary ? colors.paper : colors.forest} />}
    </Pressable>
  );
}

export function Screen({ children, style }) {
  return (
    <ScrollView alwaysBounceVertical={false} keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.screen, style]}>
      {children}
    </ScrollView>
  );
}

export function PageTitle({ children, style }) {
  return <Text accessibilityRole="header" style={[styles.pageTitle, style]}>{children}</Text>;
}

export function SectionTitle({ children }) {
  return <Text accessibilityRole="header" style={styles.sectionTitle}>{children}</Text>;
}

export function Label({ children, style }) {
  return <Text style={[styles.label, style]}>{children}</Text>;
}

export function Chip({ label, selected, onPress }) {
  return (
    <Pressable accessibilityRole="button" aria-selected={selected} accessibilityState={{ selected }} onPress={onPress}
      style={({ pressed }) => [styles.chip, selected && styles.chipSelected, pressed && styles.pressed]}>
      <Text style={[styles.chipText, selected && styles.onForest]}>{label}</Text>
    </Pressable>
  );
}

export function Header({ title, back, action }) {
  return (
    <View style={styles.header}>
      {back ? <IconButton name="chevron-back" label="Go back" onPress={back} /> : (
        <View style={styles.brand}>
          <Image source={require('../assets/rusk-mark.png')} style={styles.brandIcon} />
          <Text style={styles.brandWord}>Rusk</Text>
        </View>
      )}
      {title && <Text style={styles.headerTitle}>{title}</Text>}
      {action || (back && <View style={styles.headerSpacer} />)}
    </View>
  );
}

export function RecipePhoto({ meal, compact = false }) {
  const image = recipeImages[meal.id];
  const palette = tone[meal.color];
  return (
    <View style={[styles.photo, compact && styles.compactPhoto, { backgroundColor: palette.background }]}>
      {image ? <Image source={image} resizeMode="cover" style={styles.image} accessibilityLabel={`A serving of ${meal.name}`} /> : (
        <View style={styles.photoIllustration} accessible={false}>
          <View style={[styles.plate, { borderColor: palette.foreground }]}>
            <View style={[styles.plateCenter, { backgroundColor: palette.background }]}>
              <Icon name={meal.icon} size={56} color={palette.foreground} />
            </View>
          </View>
        </View>
      )}
    </View>
  );
}

export function Empty({ icon, title, children, action }) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}><Icon name={icon} size={27} /></View>
      <SectionTitle>{title}</SectionTitle>
      <Text style={styles.emptyText}>{children}</Text>
      {action && <View style={styles.emptyAction}>{action}</View>}
    </View>
  );
}

export function IngredientRow({ item, checked, onPress, detail, trailing }) {
  const palette = tone[item.color];
  const content = <>
    <View style={[styles.foodIcon, { backgroundColor: palette.background }]}>
      <Icon name={item.icon} color={palette.foreground} size={18} />
    </View>
    <View style={styles.ingredientText}>
      <Text style={styles.ingredientName}>{item.name}</Text>
      {detail && <Text style={styles.ingredientDetail}>{detail}</Text>}
    </View>
    {trailing && <Text style={styles.trailing}>{trailing}</Text>}
    {onPress && <View style={[styles.check, checked && styles.checked]}>
      {checked && <Icon name="checkmark" color={colors.paper} size={17} />}
    </View>}
  </>;

  if (!onPress) return <View style={styles.ingredientRow}>{content}</View>;
  return (
    <Pressable onPress={onPress} accessibilityRole="checkbox" aria-checked={checked} accessibilityState={{ checked }}
      accessibilityLabel={[item.name, detail, trailing].filter(Boolean).join(', ')}
      style={({ pressed }) => [styles.ingredientRow, pressed && styles.pressed]}>
      {content}
    </Pressable>
  );
}

export function TabBar({ selected, onChange, shoppingCount }) {
  const tabs = [
    { id: 'tonight', name: 'Tonight', icon: 'sunny-outline', active: 'sunny' },
    { id: 'plan', name: 'Plan', icon: 'calendar-outline', active: 'calendar' },
    { id: 'pantry', name: 'Pantry', icon: 'file-tray-outline', active: 'file-tray' },
    { id: 'shopping', name: 'Shopping', icon: 'basket-outline', active: 'basket' },
  ];
  return (
    <SafeAreaView edges={['bottom']} style={styles.tabBar}>
      <View accessibilityRole="tablist" style={styles.tabs}>
        {tabs.map(tab => {
          const active = tab.id === selected;
          return <Pressable key={tab.id} onPress={() => onChange(tab.id)} accessibilityRole="tab" aria-selected={active}
            accessibilityState={{ selected: active }} accessibilityLabel={tab.id === 'shopping' && shoppingCount
              ? `${tab.name}, ${shoppingCount} items` : tab.name}
            style={({ pressed }) => [styles.tab, pressed && styles.pressed]}>
            <View style={[styles.tabIcon, active && styles.tabIconActive]}>
              <Icon name={active ? tab.active : tab.icon} size={21} />
              {tab.id === 'shopping' && shoppingCount > 0 && <Text style={styles.tabBadge}>{shoppingCount}</Text>}
            </View>
            <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{tab.name}</Text>
          </Pressable>;
        })}
      </View>
    </SafeAreaView>
  );
}

export const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.canvas },
  app: { flex: 1, width: '100%', maxWidth: 560, alignSelf: 'center' },
  screen: { paddingHorizontal: 22, paddingTop: 16, paddingBottom: 30, gap: 18 },
  header: { minHeight: 61, paddingHorizontal: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: colors.line },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandIcon: { width: 34, height: 34, borderRadius: 10 },
  brandWord: { fontFamily: serif, color: colors.ink, fontWeight: '700', fontSize: 23, letterSpacing: -0.8 },
  headerTitle: { color: colors.ink, fontWeight: '700', fontSize: 15 },
  headerSpacer: { width: 44 },
  iconButton: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 15, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.paper },
  pressed: { opacity: 0.72 },
  button: { flexDirection: 'row', gap: 9, minHeight: 49, alignItems: 'center', justifyContent: 'center', borderRadius: 14, paddingHorizontal: 15, paddingVertical: 10 },
  primary: { backgroundColor: colors.forest },
  secondary: { borderWidth: 1, borderColor: colors.line, backgroundColor: colors.paper },
  quiet: { backgroundColor: colors.mist },
  disabled: { opacity: 0.45 },
  buttonLabel: { fontSize: 14, color: colors.forest, fontWeight: '700', lineHeight: 19, textAlign: 'center' },
  onForest: { color: colors.paper },
  pageTitle: { fontFamily: serif, fontSize: 43, letterSpacing: -2.3, lineHeight: 49, color: colors.ink },
  sectionTitle: { fontFamily: serif, color: colors.ink, fontSize: 25, letterSpacing: -0.6, lineHeight: 30 },
  label: { fontSize: 11, lineHeight: 15, color: colors.muted, letterSpacing: 1.35, fontWeight: '700', textTransform: 'uppercase' },
  chip: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 9, borderWidth: 1, borderColor: colors.line, borderRadius: 14, backgroundColor: colors.paper },
  chipSelected: { backgroundColor: colors.forest, borderColor: colors.forest },
  chipText: { color: colors.forest, fontWeight: '700', fontSize: 13, lineHeight: 18 },
  photo: { width: '100%', aspectRatio: 1.72, borderRadius: 19, overflow: 'hidden' },
  compactPhoto: { aspectRatio: 2.15 },
  image: { width: '100%', height: '100%' },
  photoIllustration: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  plate: { padding: 7, borderWidth: 1, borderRadius: 80, backgroundColor: colors.paper },
  plateCenter: { width: 110, height: 110, borderRadius: 60, alignItems: 'center', justifyContent: 'center' },
  empty: { alignItems: 'center', gap: 8, padding: 22, borderRadius: 19, backgroundColor: colors.paper, borderColor: colors.line, borderWidth: 1 },
  emptyIcon: { width: 54, height: 54, borderRadius: 19, backgroundColor: colors.mist, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  emptyText: { color: colors.muted, textAlign: 'center', fontSize: 14, lineHeight: 22 },
  emptyAction: { width: '100%', marginTop: 9 },
  ingredientRow: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingHorizontal: 13, paddingVertical: 10, minHeight: 57, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  foodIcon: { width: 32, height: 32, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  ingredientText: { flex: 1, gap: 3 },
  ingredientName: { fontSize: 14, lineHeight: 18, fontWeight: '700', color: colors.ink },
  ingredientDetail: { fontSize: 12, lineHeight: 16, color: colors.muted },
  trailing: { fontSize: 13, lineHeight: 18, fontWeight: '600', color: colors.ink, textAlign: 'right' },
  check: { width: 24, height: 24, borderRadius: 8, borderWidth: 1, borderColor: '#8C9685', alignItems: 'center', justifyContent: 'center' },
  checked: { backgroundColor: colors.forest, borderColor: colors.forest },
  tabBar: { backgroundColor: colors.paper, borderTopWidth: 1, borderTopColor: colors.line },
  tabs: { minHeight: 62, flexDirection: 'row', alignItems: 'stretch', paddingHorizontal: 17 },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3, paddingBottom: 3 },
  tabIcon: { minWidth: 49, minHeight: 31, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  tabIconActive: { backgroundColor: colors.mist },
  tabBadge: { position: 'absolute', right: -2, top: 0, minWidth: 17, minHeight: 17, paddingHorizontal: 3, borderRadius: 9, overflow: 'hidden', textAlign: 'center', color: colors.paper, backgroundColor: colors.tomato, fontSize: 10, lineHeight: 17, fontWeight: '700' },
  tabLabel: { fontSize: 11, lineHeight: 15, color: colors.muted, fontWeight: '600' },
  tabLabelActive: { color: colors.forest, fontWeight: '700' },
});
