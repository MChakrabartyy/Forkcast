/** One home can use billions of IPv6 addresses, so those count by network, which is the first four groups. */
export function network(address: string): string {
  if (!address.includes(':') || address.includes('.')) return address;
  const [start = '', end] = address.toLowerCase().split('::');
  const head = start ? start.split(':') : [];
  const tail = end ? end.split(':') : [];
  const groups = end === undefined ? head : [...head, ...Array<string>(Math.max(0, 8 - head.length - tail.length)).fill('0'), ...tail];
  return groups.slice(0, 4).map(group => group.replace(/^0+(?=.)/, '')).join(':');
}
