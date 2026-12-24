function validBarcode(code) {
  if (typeof code !== 'string' || !/^(?:[0-9]{8}|[0-9]{12,14})$/.test(code) || /^0+$/.test(code)) return false;
  let sum = 0;
  for (let index = code.length - 2, weight = 3; index >= 0; index--, weight = 4 - weight) {
    sum += Number(code[index]) * weight;
  }
  return (10 - sum % 10) % 10 === Number(code.at(-1));
}

module.exports = { validBarcode };
