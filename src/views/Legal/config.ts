import type { LegalText } from './types'

export const LEGAL_NOTICE: LegalText = {
  title: 'Legal notice',
  sections: [
    {
      heading: 'Information under section 5 DDG',
      paragraphs: ['Giuseppe Leo'],
      missing: ['Street and house number', 'Postcode, town and country']
    },
    {
      heading: 'Contact',
      paragraphs: [],
      missing: ['Email address', 'Phone number, or another way to be reached quickly']
    },
    {
      heading: 'Responsible for the content under section 18 (2) MStV',
      paragraphs: ['Giuseppe Leo, address as above.']
    },
    {
      heading: 'Business details',
      paragraphs: [],
      missing: ['VAT identification number, if there is one. Remove this part if there is none.']
    }
  ]
}

export const PRIVACY_POLICY: LegalText = {
  title: 'Privacy',
  sections: [
    {
      heading: 'Who is responsible',
      paragraphs: ['Giuseppe Leo is responsible for the data processed on this site.'],
      missing: ['Postal address and email address, the same as in the legal notice']
    },
    {
      heading: 'Opening the page',
      paragraphs: [
        'To deliver the page, the server receives your IP address, the address you asked for, the time and the browser you use. The site runs on a server of Hetzner Online GmbH, a German hosting company. The legal basis is the legitimate interest in running the site safely, Art. 6 (1) (f) GDPR.',
        'Fonts, images and the 3D model come from this server. This site sets no cookies.'
      ],
      missing: ['Server location, and whether access logs are kept and for how long']
    },
    {
      heading: 'Visitor statistics with Umami',
      paragraphs: [
        'Umami Cloud counts page views without cookies. Your browser loads a script from cloud.umami.is and sends the page, the referring page, the browser, the operating system, the screen size, the language and, as with every request, your IP address, from which the country is worked out.'
      ],
      missing: [
        'Legal basis, storage period, data processing agreement and place of processing for Umami'
      ]
    },
    {
      heading: 'Error reports with Sentry',
      paragraphs: [
        'When something on the page breaks, the error, the page address, the browser and the operating system are sent to Sentry, so that it can be fixed. Sentry is a service of Functional Software, Inc. in the United States.'
      ],
      missing: [
        'Legal basis, storage period, data processing agreement and place of processing for Sentry'
      ]
    },
    {
      heading: 'Links to other sites',
      paragraphs: [
        'Links to LinkedIn, GitHub and my other sites are plain links. Nothing is sent to them until you follow one.'
      ]
    },
    {
      heading: 'Your rights',
      paragraphs: [
        'You can ask for access to your data, for its correction, deletion or restriction, and for a copy of it in a portable format. You can object to processing that is based on a legitimate interest.',
        'You can also complain to a data protection authority. For Potsdam that is the Landesbeauftragte für den Datenschutz und für das Recht auf Akteneinsicht Brandenburg.'
      ]
    }
  ]
}
