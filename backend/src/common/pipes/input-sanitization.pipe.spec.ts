import { ArgumentMetadata } from '@nestjs/common';
import { InputSanitizationPipe } from './input-sanitization.pipe.js';

describe('InputSanitizationPipe', () => {
  const pipe = new InputSanitizationPipe();
  const meta: ArgumentMetadata = { type: 'body' };

  it('trims whitespace and strips HTML tags and script blocks', () => {
    const result = pipe.transform(
      {
        title: '  <script>alert(1)</script><b>Kopi Enak</b>  ',
        tags: ['  <i>wifi</i> ', '<style>body{}</style>colokan'],
        nested: {
          note: ' <p>Halo</p> ',
          count: 5,
        },
      },
      meta,
    );

    expect(result).toEqual({
      title: 'Kopi Enak',
      tags: ['wifi', 'colokan'],
      nested: {
        note: 'Halo',
        count: 5,
      },
    });
  });

  it('preserves password and token fields untouched', () => {
    const rawPassword = '  <P@ssw0rd!>  ';
    const result = pipe.transform(
      {
        email: '  user@pnongki.id ',
        password: rawPassword,
        refreshToken: '  tok.<raw>  ',
      },
      meta,
    );

    expect(result).toEqual({
      email: 'user@pnongki.id',
      password: rawPassword,
      refreshToken: '  tok.<raw>  ',
    });
  });
});
