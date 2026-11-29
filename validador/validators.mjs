// Copiado de https://github.com/TiBelleck/ai-document-extractor (src/validators.mjs) — mesma regra, coberta pelos testes do projeto.
const CNPJ_DV1_WEIGHTS = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
const CNPJ_DV2_WEIGHTS = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
const CPF_LENGTH = 11;
const NFE_KEY_LENGTH = 44;

function ok() {
  return { valid: true };
}

function fail(reason) {
  return { valid: false, reason };
}

function mod11ToDigit(sum) {
  const remainder = sum % 11;
  return remainder < 2 ? 0 : 11 - remainder;
}

// IN RFB 2.229/2024: o DV usa o código ASCII menos 48, então "0"-"9" valem 0-9 e "A"-"Z" valem 17-42.
function charValue(char) {
  return char.charCodeAt(0) - 48;
}

function weightedSum(chars, weights) {
  return chars.reduce((sum, char, index) => sum + charValue(char) * weights[index], 0);
}

export function normalizeTaxId(raw) {
  if (typeof raw !== 'string') return '';
  return raw.toUpperCase().replace(/[^0-9A-Z]/g, '');
}

/**
 * Aceita o CNPJ numérico antigo e o alfanumérico em vigor desde 31/07/2026.
 * A mesma regra serve para os dois: dígitos mantêm o valor, letras entram pelo ASCII.
 */
export function validateCNPJ(raw) {
  const value = normalizeTaxId(raw);

  if (value.length !== 14) {
    return fail(`CNPJ deve ter 14 caracteres, recebeu ${value.length}`);
  }
  if (!/^[0-9A-Z]{12}[0-9]{2}$/.test(value)) {
    return fail('CNPJ fora do formato [A-Z0-9]{12}[0-9]{2}');
  }
  if (/^(.)\1{13}$/.test(value)) {
    return fail('CNPJ com todos os caracteres iguais');
  }

  const chars = value.split('');
  const dv1 = mod11ToDigit(weightedSum(chars.slice(0, 12), CNPJ_DV1_WEIGHTS));
  if (dv1 !== Number(chars[12])) {
    return fail(`primeiro dígito verificador não confere (esperado ${dv1})`);
  }

  const dv2 = mod11ToDigit(weightedSum(chars.slice(0, 13), CNPJ_DV2_WEIGHTS));
  if (dv2 !== Number(chars[13])) {
    return fail(`segundo dígito verificador não confere (esperado ${dv2})`);
  }

  return { valid: true, normalized: value, alphanumeric: /[A-Z]/.test(value.slice(0, 12)) };
}

export function validateCPF(raw) {
  const value = normalizeTaxId(raw);

  if (value.length !== CPF_LENGTH) {
    return fail(`CPF deve ter 11 dígitos, recebeu ${value.length}`);
  }
  if (!/^[0-9]{11}$/.test(value)) {
    return fail('CPF só aceita dígitos');
  }
  if (/^(\d)\1{10}$/.test(value)) {
    return fail('CPF com todos os dígitos iguais');
  }

  const digits = value.split('').map(Number);
  for (const [length, position] of [[9, 9], [10, 10]]) {
    let sum = 0;
    for (let i = 0; i < length; i++) {
      sum += digits[i] * (length + 1 - i);
    }
    if (mod11ToDigit(sum) !== digits[position]) {
      return fail(`dígito verificador ${position === 9 ? 1 : 2} não confere`);
    }
  }

  return { valid: true, normalized: value };
}

/**
 * Chave de acesso da NF-e: 43 dígitos de conteúdo + 1 DV por módulo 11,
 * com pesos ciclando de 2 a 9 da direita para a esquerda.
 */
export function validateNFeKey(raw) {
  const value = normalizeTaxId(raw);

  if (value.length !== NFE_KEY_LENGTH) {
    return fail(`chave da NF-e deve ter 44 dígitos, recebeu ${value.length}`);
  }
  if (!/^[0-9]{44}$/.test(value)) {
    return fail('chave da NF-e só aceita dígitos');
  }

  const digits = value.split('').map(Number);
  let sum = 0;
  let weight = 2;
  for (let i = 42; i >= 0; i--) {
    sum += digits[i] * weight;
    weight = weight === 9 ? 2 : weight + 1;
  }

  if (mod11ToDigit(sum) !== digits[43]) {
    return fail('dígito verificador da chave não confere');
  }

  return {
    valid: true,
    normalized: value,
    uf: value.slice(0, 2),
    issuerCNPJ: value.slice(6, 20),
    number: value.slice(25, 34),
  };
}

/**
 * O erro mais comum de extração por LLM é o número plausível mas errado.
 * A soma dos itens é a única checagem que pega isso sem consultar nada externo.
 */
export function validateTotals(items, declaredTotal, toleranceInCents = 2) {
  if (!Array.isArray(items) || items.length === 0) {
    return fail('nenhum item para somar');
  }
  if (typeof declaredTotal !== 'number' || Number.isNaN(declaredTotal)) {
    return fail('total declarado ausente ou não numérico');
  }

  let sumInCents = 0;
  for (const [index, item] of items.entries()) {
    const quantity = Number(item?.quantity);
    const unitPrice = Number(item?.unitPrice);
    if (!Number.isFinite(quantity) || !Number.isFinite(unitPrice)) {
      return fail(`item ${index + 1} com quantidade ou preço não numérico`);
    }
    sumInCents += Math.round(quantity * unitPrice * 100);
  }

  const declaredInCents = Math.round(declaredTotal * 100);
  const differenceInCents = Math.abs(sumInCents - declaredInCents);

  if (differenceInCents > toleranceInCents) {
    return {
      ...fail(
        `soma dos itens (${(sumInCents / 100).toFixed(2)}) difere do total declarado ` +
        `(${declaredTotal.toFixed(2)}) em ${(differenceInCents / 100).toFixed(2)}`
      ),
      computedTotal: sumInCents / 100,
      differenceInCents,
    };
  }

  return { valid: true, computedTotal: sumInCents / 100, differenceInCents };
}

export function validateIssueDate(raw, { today = new Date(), maxAgeInDays = 3650 } = {}) {
  if (typeof raw !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return fail('data de emissão deve estar em ISO (AAAA-MM-DD)');
  }

  const parsed = new Date(`${raw}T00:00:00Z`);
  // O Date do JS faz rollover silencioso: "2026-02-30" vira 02/03. Comparar de volta é o que pega.
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== raw) {
    return fail('data de emissão inexistente no calendário');
  }

  const daysFromToday = (today.getTime() - parsed.getTime()) / 86_400_000;
  if (daysFromToday < -1) {
    return fail('data de emissão no futuro');
  }
  if (daysFromToday > maxAgeInDays) {
    return fail(`data de emissão anterior ao limite de ${maxAgeInDays} dias`);
  }

  return { valid: true, normalized: raw };
}
