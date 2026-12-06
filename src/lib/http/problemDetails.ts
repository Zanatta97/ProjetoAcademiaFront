import { ApiError, NetworkError } from './ApiError';

/** Corpo de erro da API (RFC 9457). Na validação, `errors` traz as mensagens por campo. */
export interface ProblemDetails {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  traceId?: string;
  errors?: Record<string, string[]>;
}

/** Onde o erro aconteceu: muda a mensagem de alguns status (ex.: 401 no login). */
export type ErrorContext = 'default' | 'login' | 'register';

interface IdentityErrorTranslation {
  field: 'email' | 'password';
  message: string;
}

/**
 * Códigos do ASP.NET Core Identity que chegam como chave de `errors` no cadastro, com a descrição
 * em inglês. O app troca pela mensagem em português e pelo campo do formulário.
 * No `MapIdentityApi`, o nome de usuário é o próprio e-mail.
 */
const identityErrors: Record<string, IdentityErrorTranslation> = {
  DuplicateEmail: { field: 'email', message: 'Este e-mail já está cadastrado.' },
  DuplicateUserName: { field: 'email', message: 'Este e-mail já está cadastrado.' },
  InvalidEmail: { field: 'email', message: 'Informe um e-mail válido.' },
  InvalidUserName: { field: 'email', message: 'Informe um e-mail válido.' },
  PasswordTooShort: {
    field: 'password',
    message: 'A senha precisa ter pelo menos 8 caracteres.',
  },
  PasswordRequiresNonAlphanumeric: {
    field: 'password',
    message: 'A senha precisa ter pelo menos um caractere especial.',
  },
  PasswordRequiresDigit: {
    field: 'password',
    message: 'A senha precisa ter pelo menos um número.',
  },
  PasswordRequiresLower: {
    field: 'password',
    message: 'A senha precisa ter pelo menos uma letra minúscula.',
  },
  PasswordRequiresUpper: {
    field: 'password',
    message: 'A senha precisa ter pelo menos uma letra maiúscula.',
  },
  PasswordRequiresUniqueChars: {
    field: 'password',
    message: 'A senha precisa ter mais caracteres diferentes.',
  },
};

const messages = {
  offline: 'Sem conexão com o servidor. Verifique a internet e tente de novo.',
  timeout: 'O servidor demorou para responder. Tente de novo.',
  badRequest: 'Os dados enviados são inválidos.',
  unauthorized: 'Sua sessão expirou. Entre novamente.',
  invalidCredentials: 'E-mail ou senha incorretos.',
  forbidden: 'Você não tem permissão para esta ação.',
  notFound: 'O registro não foi encontrado.',
  conflict: 'Esta ação entra em conflito com dados já salvos.',
  tooManyRequests: 'Muitas tentativas seguidas. Aguarde um minuto e tente de novo.',
  server: 'O servidor encontrou um problema. Tente de novo em instantes.',
  unknown: 'Algo deu errado. Tente de novo.',
} as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function safeJsonParse(body: string): unknown {
  if (!body) {
    return undefined;
  }
  try {
    return JSON.parse(body) as unknown;
  } catch {
    return undefined;
  }
}

function readErrors(value: unknown): Record<string, string[]> | undefined {
  if (!isRecord(value)) {
    return undefined;
  }

  const errors: Record<string, string[]> = {};
  for (const [key, list] of Object.entries(value)) {
    if (Array.isArray(list)) {
      errors[key] = list.filter((item): item is string => typeof item === 'string');
    } else if (typeof list === 'string') {
      errors[key] = [list];
    }
  }
  return errors;
}

/**
 * Lê o corpo de uma resposta de erro. Corpo vazio ou que não é JSON vira um `ProblemDetails`
 * mínimo com o status, para o resto do app tratar todo erro da API do mesmo jeito.
 */
export function parseProblemDetails(body: string, status: number): ProblemDetails {
  const parsed = safeJsonParse(body);

  if (!isRecord(parsed)) {
    return { status };
  }

  const text = (key: string): string | undefined => {
    const value = parsed[key];
    return typeof value === 'string' ? value : undefined;
  };

  return {
    type: text('type'),
    title: text('title'),
    status: typeof parsed.status === 'number' ? parsed.status : status,
    detail: text('detail'),
    traceId: text('traceId'),
    errors: readErrors(parsed.errors),
  };
}

/** `Email` e `Password` (PascalCase do .NET) viram `email` e `password`, como no formulário. */
function toFieldName(key: string): string {
  return key
    .split('.')
    .map((part) => (part ? part.charAt(0).toLowerCase() + part.slice(1) : part))
    .join('.');
}

/**
 * Erros por campo, com uma mensagem por campo e nomes no padrão do formulário. Os códigos do
 * Identity são traduzidos e atribuídos ao campo certo. Erro sem campo conhecido fica de fora.
 */
export function getFieldErrors(error: unknown): Record<string, string> {
  if (!(error instanceof ApiError)) {
    return {};
  }

  const result: Record<string, string> = {};
  for (const [key, list] of Object.entries(error.fieldErrors)) {
    const identity = identityErrors[key];
    if (identity) {
      result[identity.field] ??= identity.message;
      continue;
    }

    const message = list[0];
    if (key && message) {
      result[toFieldName(key)] ??= message;
    }
  }
  return result;
}

function firstValidationMessage(error: ApiError): string | undefined {
  const translated = Object.values(getFieldErrors(error));
  return translated[0];
}

/** Mensagem em português para mostrar ao usuário, qualquer que seja o erro. */
export function getErrorMessage(error: unknown, context: ErrorContext = 'default'): string {
  if (error instanceof NetworkError) {
    return error.reason === 'timeout' ? messages.timeout : messages.offline;
  }

  if (!(error instanceof ApiError)) {
    return messages.unknown;
  }

  const { status, problem } = error;

  if (status === 400) {
    return firstValidationMessage(error) ?? problem.detail ?? messages.badRequest;
  }
  if (status === 401) {
    // O login do Identity responde 401 com `detail: "Failed"`: a mensagem é do app, não da API.
    return context === 'login' ? messages.invalidCredentials : messages.unauthorized;
  }
  if (status === 403) {
    return messages.forbidden;
  }
  if (status === 404) {
    return problem.detail ?? messages.notFound;
  }
  if (status === 409) {
    return problem.detail ?? messages.conflict;
  }
  if (status === 422) {
    return firstValidationMessage(error) ?? problem.detail ?? messages.badRequest;
  }
  if (status === 429) {
    return messages.tooManyRequests;
  }
  if (status >= 500) {
    // Erro 500 nunca traz detalhe interno: a mensagem é sempre a genérica.
    return messages.server;
  }
  return problem.detail ?? messages.unknown;
}
