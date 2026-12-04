import { site } from './site';

export const structuredData = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: 'Chuck Hsu',
  alternateName: 'Chuck Hsu',
  jobTitle: site.englishTitle,
  url: site.url,
  knowsAbout: ['iOS', 'Objective-C', 'Swift', 'Android', 'Kotlin', 'Flutter', 'Dart', 'API Integration', 'SIP/VoIP', 'BLE', 'AI-assisted development', 'Remote Work'],
  worksFor: { '@type': 'Organization', name: 'Independent / Remote collaboration' },
  description: site.description,
  sameAs: ['https://github.com/iamshun'],
};
