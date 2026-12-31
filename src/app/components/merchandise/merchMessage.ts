export function buildMerchEnquiryMessage(names: string[]): string {
  return [
    'Hi 51 Rainbow! I like these merchandise products:',
    '',
    ...names.map((name, index) => `${index + 1}. ${name}`),
    '',
    'Please share more details about them.',
  ].join('\n');
}
