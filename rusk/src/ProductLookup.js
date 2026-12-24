import { useEffect, useRef, useState } from 'react';
import { Image, Linking, Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import BarcodePhoto from './BarcodePhoto';
import { validBarcode } from './barcode.cjs';
import { ingredients, money, normalizeProduct } from './kitchen';
import { Button, Chip, Icon, Label, PageTitle, Screen, SectionTitle, colors } from './ui';

const exampleCode = '0076808280081';
const apiOrigin = Platform.OS === 'web' ? '' : 'https://forkcast-kitchen.vercel.app';

function linkedIngredient(product) {
  const name = product.name.toLowerCase();
  if (/\b(spaghetti|penne|rigatoni|fusilli|linguine|macaroni)\b/.test(name)) return 'pasta';
  return Object.keys(ingredients).find(id => name.includes(ingredients[id].name.toLowerCase())) ?? null;
}

function priceDate(value) {
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(value));
}

export function ProductImage({ product }) {
  const [unavailable, setUnavailable] = useState(false);
  return <View style={sheet.imageBox}>
    {product.image && !unavailable
      ? <Image source={{ uri: product.image }} accessibilityLabel={product.name + ' package'} style={sheet.productImage}
        resizeMode="contain" onError={() => setUnavailable(true)} />
      : <Icon name="cube-outline" size={27} />}
  </View>;
}

export default function ProductLookup({ onSave }) {
  const [code, setCode] = useState('');
  const [product, setProduct] = useState(null);
  const [ingredient, setIngredient] = useState(null);
  const [filter, setFilter] = useState('');
  const [choosingIngredient, setChoosingIngredient] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const request = useRef(null);

  useEffect(() => () => {
    const current = request.current;
    request.current = null;
    current?.abort();
  }, []);

  async function lookup(barcode) {
    request.current?.abort();
    request.current = null;
    setCode(barcode);
    setProduct(null);
    setFilter('');
    setChoosingIngredient(false);
    setError('');
    if (!validBarcode(barcode)) {
      setLoading(false);
      setError('Enter the full UPC or EAN printed under the barcode.');
      return;
    }
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    const timeout = setTimeout(() => controller.abort(), 12500);
    try {
      const response = await fetch(`${apiOrigin}/api/product?code=${encodeURIComponent(barcode)}`, { signal: controller.signal });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error ?? 'The product catalog is unavailable right now.');
      const result = normalizeProduct(data);
      if (!result) throw new Error('The catalog returned an incomplete product.');
      if (request.current === controller) {
        setProduct(result);
        setIngredient(linkedIngredient(result));
      }
    } catch (error) {
      if (request.current === controller) setError(error.name === 'AbortError' || error instanceof TypeError
        ? 'Couldn’t reach the catalog. Check your connection and try again.' : error.message);
    } finally {
      clearTimeout(timeout);
      if (request.current === controller) {
        request.current = null;
        setLoading(false);
      }
    }
  }

  const options = Object.entries(ingredients).filter(([, item]) => item.name.toLowerCase().includes(filter.toLowerCase().trim())).slice(0, 8);

  return <Screen>
    <View style={sheet.section}>
      <PageTitle>{product ? 'Review product' : 'Look up a barcode'}</PageTitle>
      <Text style={sheet.body}>{product ? `Barcode ${product.code}` : 'Save a packaged item to your pantry and link it to a recipe ingredient.'}</Text>
    </View>
    {!product && <View style={sheet.form}>
      <BarcodePhoto onCode={lookup} disabled={loading} />
      {Platform.OS === 'web' && <Text style={sheet.body}>Photos stay on this device. Only the barcode is sent for lookup.</Text>}
      <Label>Barcode digits</Label>
      <TextInput accessibilityLabel="Barcode digits" placeholder="e.g. 0076808280081" placeholderTextColor={colors.muted} style={sheet.input}
        inputMode="numeric" keyboardType="number-pad" maxLength={14} value={code} editable={!loading}
        onChangeText={value => { setCode(value.replace(/\D/g, '')); setProduct(null); setError(''); }} onSubmitEditing={() => lookup(code)} />
      <Button label={loading ? 'Checking catalogs…' : 'Find product'} icon="search-outline" onPress={() => lookup(code)} disabled={loading || !code} />
      <Button label="Try Barilla spaghetti" variant="quiet" onPress={() => lookup(exampleCode)} disabled={loading} />
      {error ? <Text accessibilityRole="alert" style={sheet.error}>{error}</Text> : null}
    </View>}
    {product && <>
      <View style={sheet.result}>
        <View style={sheet.productRow}>
          <ProductImage key={product.code} product={product} />
          <View style={sheet.productCopy}>
            <SectionTitle>{product.name}</SectionTitle>
            <Text style={sheet.body}>{[product.brand, product.quantity].filter(Boolean).join(' · ') || product.code}</Text>
            <Text accessibilityRole="link" style={sheet.link} onPress={() => Linking.openURL(`https://world.openfoodfacts.org/product/${product.code}`)}>Product &amp; photo · Open Food Facts ↗</Text>
          </View>
        </View>
        <View style={sheet.price}>
          <Label>Observed U.S. package price</Label>
          {product.observation ? <>
            <Text style={sheet.value}>{money(product.observation.cents)}</Text>
            <Text style={sheet.body}>Recorded {priceDate(product.observation.date)}</Text>
          </> : <Text style={sheet.body}>{product.priceStatus === 'unavailable' ? 'Price lookup is temporarily unavailable.' : 'No U.S. price has been reported for this barcode.'}</Text>}
          <Text accessibilityRole="link" style={sheet.link} onPress={() => Linking.openURL(`https://prices.openfoodfacts.org/products/${product.code}`)}>Open Prices ↗</Text>
        </View>
      </View>
      <View style={sheet.section}>
        <SectionTitle>Track as an ingredient</SectionTitle>
        <Text style={sheet.body}>{ingredient ? `${ingredients[ingredient].name} will count as on hand for matching dinners.` : 'Choose a recipe ingredient, or save the product on its own.'}</Text>
        {choosingIngredient ? <>
          <TextInput accessibilityLabel="Search ingredient to link" value={filter} onChangeText={setFilter} placeholder="Search ingredients" placeholderTextColor={colors.muted} style={sheet.input} />
          <View style={sheet.chips}>
            {options.map(([id, item]) => <Chip key={id} label={item.name} selected={id === ingredient}
              onPress={() => { setIngredient(id); setChoosingIngredient(false); }} />)}
          </View>
          <Button label="Save without a recipe link" variant="quiet" onPress={() => { setIngredient(null); setChoosingIngredient(false); }} />
        </> : <Button label={ingredient ? 'Change ingredient' : 'Choose an ingredient'} variant="secondary" onPress={() => { setFilter(''); setChoosingIngredient(true); }} />}
        <Button label="Save to pantry" icon="file-tray-outline" onPress={() => onSave({ ...product, ingredientId: ingredient })} />
        <Button label="Look up another barcode" variant="quiet" icon="barcode-outline" onPress={() => { setProduct(null); setCode(''); }} />
      </View>
    </>}
  </Screen>;
}

const sheet = StyleSheet.create({
  section: { gap: 10 },
  form: { gap: 10, padding: 15, backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line, borderRadius: 19 },
  result: { gap: 14, padding: 15, backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line, borderRadius: 19 },
  productRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  productCopy: { flex: 1, gap: 4 },
  imageBox: { width: 76, height: 76, backgroundColor: '#FFF', borderRadius: 12, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  productImage: { width: '88%', height: '88%' },
  price: { gap: 5, padding: 12, borderRadius: 12, backgroundColor: colors.mist },
  value: { color: colors.ink, fontSize: 28, fontWeight: '700', fontVariant: ['tabular-nums'] },
  body: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  link: { color: colors.forest, textDecorationLine: 'underline', fontSize: 12, lineHeight: 18 },
  error: { color: colors.tomato, fontSize: 14, lineHeight: 20 },
  input: { borderWidth: 1, borderColor: colors.line, borderRadius: 12, paddingHorizontal: 13, minHeight: 47, fontSize: 16, color: colors.ink, backgroundColor: colors.paper },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
});
