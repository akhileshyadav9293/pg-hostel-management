export function amountInWords(amount) {
  const value = Math.round(Number(amount) || 0);
  if (!value) return 'Zero rupees only';
  const ones = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  const underThousand = (number) => {
    const hundred = Math.floor(number / 100);
    const rest = number % 100;
    return `${hundred ? `${ones[hundred]} hundred ` : ''}${rest < 20 ? ones[rest] : `${tens[Math.floor(rest / 10)]} ${ones[rest % 10]}`}`.trim();
  };
  const crore = Math.floor(value / 10000000);
  const lakh = Math.floor((value % 10000000) / 100000);
  const thousand = Math.floor((value % 100000) / 1000);
  const rest = value % 1000;
  const words = [
    crore ? `${underThousand(crore)} crore` : '',
    lakh ? `${underThousand(lakh)} lakh` : '',
    thousand ? `${underThousand(thousand)} thousand` : '',
    rest ? underThousand(rest) : '',
  ].filter(Boolean).join(' ');
  return `${words.replace(/\b\w/g, (letter) => letter.toUpperCase())} rupees only`;
}
