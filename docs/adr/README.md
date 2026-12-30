# Decisões de arquitetura (ADRs)

Cada arquivo registra uma decisão: o contexto, o que foi decidido e o que isso custa. ADRs são os limites do projeto. Código que contraria um ADR aceito está errado, ou o ADR precisa ser substituído por outro.

| Nº                                             | Decisão                                       | Status               |
| ---------------------------------------------- | --------------------------------------------- | -------------------- |
| [0001](0001-registrar-decisoes-em-adrs.md)     | Registrar decisões em ADRs                    | Aceito               |
| [0002](0002-expo-e-react-native.md)            | Expo, React Native e Expo Router              | Aceito               |
| [0003](0003-estrutura-e-fronteiras.md)         | Estrutura de pastas e fronteiras              | Aceito               |
| [0004](0004-design-system.md)                  | Design system próprio com tokens e StyleSheet | Aceito               |
| [0005](0005-tipografia-e-tema.md)              | Playfair Display + Inter, só tema claro       | Aceito               |
| [0006](0006-permissoes.md)                     | Permissões: localização em uso e câmera       | Aceito               |
| [0007](0007-performance.md)                    | Regras de performance                         | Aceito               |
| [0008](0008-integracao-com-o-back-end.md)      | Integração com o back-end Laravel             | Proposto             |
| [0009](0009-idioma.md)                         | Código em inglês, interface em português      | Aceito               |
| [0010](0010-login-com-google.md)               | Login com Google                              | Aceito               |
| [0011](0011-narrativa-do-onboarding.md)        | Narrativa do onboarding                       | Aceito               |
| [0012](0012-ditado-por-voz.md)                 | Ditado por voz na narrativa                   | Aceito               |
| [0013](0013-endereco-por-cep.md)               | Endereço pelo CEP com ViaCEP                  | Aceito               |
| [0014](0014-sincronizacao-de-localizacao.md)   | Sincronização de localização                  | Aceito               |
| [0015](0015-recaptcha-no-cadastro.md)          | reCAPTCHA no cadastro                         | Aceito               |
| [0016](0016-foto-desfocada-antes-do-match.md)  | Foto desfocada antes do match                 | Substituído por 0021 |
| [0017](0017-onboarding-em-cinco-etapas.md)     | Onboarding em cinco etapas                    | Proposto             |
| [0018](0018-reducao-de-foto-no-app.md)         | Redução de foto no app                        | Proposto             |
| [0019](0019-tempo-real-no-chat.md)             | Tempo real no chat                            | Aceito               |
| [0020](0020-conexao-http-no-android.md)        | Conexão HTTP no Android                       | Proposto             |
| [0021](0021-fotos-de-terceiros-e-revelacao.md) | Fotos de terceiros e revelação no chat        | Aceito               |
| [0022](0022-questionario-antes-das-fotos.md)   | Questionário antes das fotos                  | Aceito               |
| [0023](0023-notificacoes-push.md)              | Notificações push no MVP                      | Aceito               |

## Como criar um ADR

1. Copie o modelo abaixo para `NNNN-titulo-curto.md`, com o próximo número.
2. Status começa em `Proposto` e vira `Aceito` quando a equipe concordar.
3. Não reescreva um ADR aceito. Para mudar a decisão, crie outro e marque o antigo como `Substituído por NNNN`.
4. Atualize a tabela acima.

```markdown
# NNNN. Título

- Status: Proposto | Aceito | Substituído por NNNN
- Data: AAAA-MM-DD

## Contexto

## Decisão

## Consequências
```
