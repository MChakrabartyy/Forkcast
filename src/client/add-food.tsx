'use client';
import { useEffect, useRef, useState } from 'react';
import { searchIngredients } from '../domain/catalogue.ts';
import { dayLabel } from '../domain/dates.ts';
import { suggestUseBy } from '../domain/shelf.ts';
import type { Ingredient } from '../domain/types.ts';
import type { Product } from '../server/products.ts';
import type { FoodInput } from './actions.ts';
import { Icon, Sheet, UseByDot } from './parts.tsx';
import { act, send, useKitchen } from './store.ts';

export const newId = () => crypto.randomUUID();

const usual = ['eggs', 'milk', 'onions', 'chicken-breast', 'spinach', 'tomatoes', 'rice', 'pasta', 'cheddar', 'potatoes', 'carrots', 'bread', 'yogurt', 'ground-beef', 'lemons', 'canned-tomatoes'];

/** Search box and suggestions, shared by first run and the kitchen. */
export function FoodPicker({ today, taken, onAdd }: { today: string; taken: string[]; onAdd: (food: FoodInput) => void }) {
  const [text, setText] = useState('');
  const box = useRef<HTMLInputElement>(null);
  const typed = text.trim();
  const found = typed ? searchIngredients(typed, 7) : usual.flatMap(id => searchIngredients(id.replace(/-/g, ' '), 1)).filter(item => !taken.includes(item.id)).slice(0, 10);
  const exact = found.some(item => [item.name, ...item.aliases].some(name => name.toLowerCase() === typed.toLowerCase()));
  function add(food: Ingredient | string) {
    onAdd(typeof food === 'string' ? { id: newId(), name: food } : { id: newId(), name: food.name, ingredientId: food.id });
    setText('');
    if (typed) box.current?.focus();
  }
  return <div className="stack">
    <form className="search" onSubmit={event => { event.preventDefault(); if (typed) add(found[0] ?? typed); }}>
      <Icon name="search" size={21} />
      <input ref={box} className="field" value={text} onChange={event => setText(event.target.value)} placeholder="Type a food, like spinach" aria-label="Food to add" autoComplete="off" enterKeyHint="done" maxLength={80} />
    </form>
    <ul className="list">
      {found.map(item => {
        const useBy = suggestUseBy(item.id, item.home, today);
        return <li key={item.id}><button className="item" onClick={() => add(item)}>
          <UseByDot useBy={useBy} today={today} />
          <span className="grow"><span className="name">{item.name}</span><span className="soft small">{useBy ? `Good until ${dayLabel(useBy, today).replace(/^T(oday|omorrow)/, 't$1')}` : 'Keeps for months'}</span></span>
          <Icon name="add" />
        </button></li>;
      })}
      {typed && !exact && <li><button className="item" onClick={() => add(typed)}>
        <span className="dot keeps" aria-hidden="true" /><span className="grow"><span className="name">Add “{typed}”</span><span className="soft small">With no use-by day</span></span><Icon name="add" />
      </button></li>}
    </ul>
  </div>;
}

function Scanner({ onFound }: { onFound: (product: Product) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [message, setMessage] = useState('Point the camera at the barcode.');
  const [digits, setDigits] = useState('');
  const [camera, setCamera] = useState(true);
  const busy = useRef(false);
  const last = useRef('');

  async function lookUp(code: string) {
    if (busy.current) return;
    busy.current = true;
    setMessage('Looking it up…');
    try {
      onFound(await send<Product>('GET', `/products/${encodeURIComponent(code)}`));
    } catch (error) {
      setMessage((error as Error).message);
    } finally {
      busy.current = false;
    }
  }

  useEffect(() => {
    let controls: { stop: () => void } | undefined;
    let gone = false;
    void (async () => {
      try {
        const [{ BrowserMultiFormatReader }, { BarcodeFormat, DecodeHintType }] = await Promise.all([import('@zxing/browser'), import('@zxing/library')]);
        const hints = new Map([[DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A, BarcodeFormat.UPC_E]]]);
        if (gone) return;
        controls = await new BrowserMultiFormatReader(hints).decodeFromConstraints({ video: { facingMode: 'environment' } }, video.current!, result => {
          const code = result?.getText();
          if (code && code !== last.current) {
            last.current = code;
            void lookUp(code);
          }
        });
        if (gone) controls.stop();
      } catch {
        if (gone) return;
        setCamera(false);
        setMessage('No camera here. Type the digits under the barcode.');
      }
    })();
    return () => { gone = true; controls?.stop(); };
    // The camera starts once, when the scanner opens.
  }, []);

  return <div className="stack">
    {camera && <div className="scanner"><video ref={video} muted playsInline /></div>}
    <p role="status">{message}</p>
    <form className="add-bar" onSubmit={event => { event.preventDefault(); void lookUp(digits.replace(/\D/g, '')); }}>
      <input className="field" inputMode="numeric" value={digits} onChange={event => setDigits(event.target.value)} placeholder="Barcode digits" aria-label="Barcode digits" />
      <button className="button" disabled={!digits.trim()}>Look up</button>
    </form>
    <p className="soft small">Products come from Open Food Facts, a free catalogue anyone can add to.</p>
  </div>;
}

export function AddFood({ onClose, scan = false }: { onClose: () => void; scan?: boolean }) {
  const { today, pantry } = useKitchen();
  const [scanning, setScanning] = useState(scan);
  const [added, setAdded] = useState<string[]>([]);
  const [unsure, setUnsure] = useState<string | null>(null);
  function add(food: FoodInput) {
    act({ type: 'addFood', foods: [food] });
    setAdded(names => [food.name, ...names]);
    setUnsure(food.ingredientId === null ? food.name : null);
  }
  return <Sheet title="Add food" onClose={onClose}>
    <div className="stack">
      {added.length > 0 && <p role="status">Added {added.slice(0, 3).join(', ')}{added.length > 3 ? ` and ${added.length - 3} more` : ''}.</p>}
      {unsure && <p className="soft small">Rusk can’t tell which food {unsure} is, so it has no use-by day and won’t count towards recipes. If it’s a plain ingredient, add it by name below.</p>}
      {scanning
        ? <Scanner onFound={product => {
          add({ id: newId(), name: product.name, ingredientId: product.ingredientId, ...(product.place && { place: product.place }), amount: product.size });
          setScanning(false);
        }} />
        : <FoodPicker today={today} taken={pantry.flatMap(item => item.ingredientId ?? [])} onAdd={add} />}
      <button className="button plain" onClick={() => setScanning(!scanning)}>{scanning ? 'Type it instead' : <><Icon name="scan" /> Scan a barcode</>}</button>
    </div>
  </Sheet>;
}
