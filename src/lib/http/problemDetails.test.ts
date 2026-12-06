import { ApiError, NetworkError } from '@/lib/http/ApiError';
import { getErrorMessage, getFieldErrors, parseProblemDetails } from '@/lib/http/problemDetails';

const apiError = (status: number, problem: Record<string, unknown> = {}) =>
  new ApiError(status, parseProblemDetails(JSON.stringify({ status, ...problem }), status));

describe('parseProblemDetails', () => {
  it('lê os campos do ProblemDetails e os erros de validação', () => {
    const problem = parseProblemDetails(
      JSON.stringify({
        type: 'https://tools.ietf.org/html/rfc9110#section-15.5.1',
        title: 'One or more validation errors occurred.',
        status: 400,
        detail: 'Dados inválidos',
        traceId: '00-abc-01',
        errors: { Name: ['O nome é obrigatório.'] },
      }),
      400,
    );

    expect(problem).toEqual({
      type: 'https://tools.ietf.org/html/rfc9110#section-15.5.1',
      title: 'One or more validation errors occurred.',
      status: 400,
      detail: 'Dados inválidos',
      traceId: '00-abc-01',
      errors: { Name: ['O nome é obrigatório.'] },
    });
  });

  it('com corpo vazio ou que não é JSON, devolve só o status', () => {
    expect(parseProblemDetails('', 500)).toEqual({ status: 500 });
    expect(parseProblemDetails('<html>Bad Gateway</html>', 502)).toEqual({ status: 502 });
  });
});

describe('formato real da API', () => {
  it('validação do FluentValidation: chaves em PascalCase, traceId e mensagem em português', () => {
    const body = JSON.stringify({
      type: 'https://tools.ietf.org/html/rfc9110#section-15.5.1',
      title: 'Dados inválidos',
      status: 400,
      errors: { Weight: ['O peso deve ser maior que 0 e até 500 kg.'] },
      traceId: '00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01',
    });
    const error = new ApiError(400, parseProblemDetails(body, 400));

    expect(error.problem.traceId).toBe('00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01');
    expect(getFieldErrors(error)).toEqual({ weight: 'O peso deve ser maior que 0 e até 500 kg.' });
    expect(getErrorMessage(error)).toBe('O peso deve ser maior que 0 e até 500 kg.');
  });

  it('regra de negócio (DomainException): 400 sem detail nem errors usa a mensagem genérica', () => {
    const body = JSON.stringify({
      type: 'https://tools.ietf.org/html/rfc9110#section-15.5.1',
      title: 'Regra de Negócio Violada',
      status: 400,
      traceId: '00-abc-01',
    });

    expect(getErrorMessage(new ApiError(400, parseProblemDetails(body, 400)))).toBe(
      'Os dados enviados são inválidos.',
    );
  });

  it('404 e 409 da API não trazem detail: usam as mensagens do app', () => {
    const notFound = JSON.stringify({ status: 404, title: 'Não encontrado', traceId: 'x' });
    const conflict = JSON.stringify({ status: 409, title: 'Conflito de dados', traceId: 'x' });

    expect(getErrorMessage(new ApiError(404, parseProblemDetails(notFound, 404)))).toBe(
      'O registro não foi encontrado.',
    );
    expect(getErrorMessage(new ApiError(409, parseProblemDetails(conflict, 409)))).toBe(
      'Esta ação entra em conflito com dados já salvos.',
    );
  });
});

describe('ApiError', () => {
  it('expõe status, problem e fieldErrors', () => {
    const error = apiError(400, { errors: { Email: ['Inválido'] } });

    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(400);
    expect(error.fieldErrors).toEqual({ Email: ['Inválido'] });
  });

  it('sem errors, fieldErrors é vazio', () => {
    expect(apiError(404).fieldErrors).toEqual({});
  });
});

describe('getFieldErrors', () => {
  it('converte o nome do campo para camelCase e fica com a primeira mensagem', () => {
    const error = apiError(400, {
      errors: { Name: ['O nome é obrigatório.', 'Outro erro'], 'Exercises[0].RestSeconds': ['x'] },
    });

    expect(getFieldErrors(error)).toEqual({
      name: 'O nome é obrigatório.',
      'exercises[0].restSeconds': 'x',
    });
  });

  it('traduz os códigos do Identity e leva ao campo certo', () => {
    const error = apiError(400, {
      errors: {
        DuplicateUserName: ["Username 'ana@exemplo.com' is already taken."],
        PasswordTooShort: ['Passwords must be at least 8 characters.'],
        PasswordRequiresNonAlphanumeric: ['Passwords must have at least one non alphanumeric.'],
      },
    });

    expect(getFieldErrors(error)).toEqual({
      email: 'Este e-mail já está cadastrado.',
      password: 'A senha precisa ter pelo menos 8 caracteres.',
    });
  });

  it.each([
    ['DuplicateEmail', 'email', 'Este e-mail já está cadastrado.'],
    ['InvalidEmail', 'email', 'Informe um e-mail válido.'],
    [
      'PasswordRequiresNonAlphanumeric',
      'password',
      'A senha precisa ter pelo menos um caractere especial.',
    ],
    ['PasswordRequiresDigit', 'password', 'A senha precisa ter pelo menos um número.'],
    ['PasswordRequiresUpper', 'password', 'A senha precisa ter pelo menos uma letra maiúscula.'],
  ])('traduz %s', (code, field, message) => {
    expect(getFieldErrors(apiError(400, { errors: { [code]: ['english'] } }))).toEqual({
      [field]: message,
    });
  });

  it('erro que não é da API não tem campos', () => {
    expect(getFieldErrors(new NetworkError('offline'))).toEqual({});
    expect(getFieldErrors(new Error('x'))).toEqual({});
  });
});

describe('getErrorMessage', () => {
  it('401 no login vira "E-mail ou senha incorretos."', () => {
    expect(
      getErrorMessage(apiError(401, { title: 'Unauthorized', detail: 'Failed' }), 'login'),
    ).toBe('E-mail ou senha incorretos.');
  });

  it('401 fora do login avisa que a sessão expirou', () => {
    expect(getErrorMessage(apiError(401))).toBe('Sua sessão expirou. Entre novamente.');
  });

  it('400 com validação usa a primeira mensagem traduzida', () => {
    const error = apiError(400, { errors: { DuplicateEmail: ['Email is taken.'] } });

    expect(getErrorMessage(error, 'register')).toBe('Este e-mail já está cadastrado.');
  });

  it('400, 404 e 409 usam o detail da API quando existe', () => {
    expect(getErrorMessage(apiError(400, { detail: 'Ficha sem exercícios.' }))).toBe(
      'Ficha sem exercícios.',
    );
    expect(getErrorMessage(apiError(404, { detail: 'Ficha não encontrada.' }))).toBe(
      'Ficha não encontrada.',
    );
    expect(getErrorMessage(apiError(409))).toBe('Esta ação entra em conflito com dados já salvos.');
  });

  it.each([
    [403, 'Você não tem permissão para esta ação.'],
    [404, 'O registro não foi encontrado.'],
    [429, 'Muitas tentativas seguidas. Aguarde um minuto e tente de novo.'],
    [500, 'O servidor encontrou um problema. Tente de novo em instantes.'],
    [503, 'O servidor encontrou um problema. Tente de novo em instantes.'],
  ])('status %i', (status, message) => {
    expect(getErrorMessage(apiError(status))).toBe(message);
  });

  it('500 nunca mostra o detail', () => {
    expect(getErrorMessage(apiError(500, { detail: 'NullReferenceException' }))).toBe(
      'O servidor encontrou um problema. Tente de novo em instantes.',
    );
  });

  it('falha de rede e timeout têm mensagens próprias', () => {
    expect(getErrorMessage(new NetworkError('offline'))).toBe(
      'Sem conexão com o servidor. Verifique a internet e tente de novo.',
    );
    expect(getErrorMessage(new NetworkError('timeout'))).toBe(
      'O servidor demorou para responder. Tente de novo.',
    );
  });

  it('erro desconhecido tem mensagem genérica', () => {
    expect(getErrorMessage(new TypeError('x'))).toBe('Algo deu errado. Tente de novo.');
  });
});
