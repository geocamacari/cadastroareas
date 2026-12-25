export const config = {
  matcher: '/:path*',
};

export default function middleware(request) {
  const authHeader = request.headers.get('authorization');

  // Recomenda-se configurar AUTH_USER e AUTH_PASS nas Variáveis de Ambiente da Vercel
  const validUser = process.env.AUTH_USER || 'sedur';
  const validPass = process.env.AUTH_PASS || 'DefinaUmaSenhaForteAqui';

  if (authHeader && authHeader.startsWith('Basic ')) {
    try {
      const base64Credentials = authHeader.slice(6).trim();
      const decoded = atob(base64Credentials);
      const separatorIndex = decoded.indexOf(':');

      if (separatorIndex !== -1) {
        const user = decoded.slice(0, separatorIndex);
        const pass = decoded.slice(separatorIndex + 1);

        if (user === validUser && pass === validPass) {
          // Libera o acesso aos arquivos estáticos (index.html, layers/, etc.)
          return new Response(null, {
            headers: {
              'x-middleware-next': '1',
              'X-Robots-Tag': 'noindex, nofollow, noarchive',
            },
          });
        }
      }
    } catch (e) {
      // Credencial malformada: segue para solicitar autenticação novamente
    }
  }

  return new Response('Acesso restrito — Cadastro de Áreas (SEDUR/PMC).', {
    status: 401,
    headers: {
      'WWW-Authenticate': 'Basic realm="Cadastro de Areas SEDUR - Acesso Restrito"',
      'X-Robots-Tag': 'noindex, nofollow, noarchive',
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
}