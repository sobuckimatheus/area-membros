import { Resend } from 'resend'

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null
const BREVO_API_KEY = process.env.BREVO_API_KEY

interface WelcomeEmailParams {
  to: string
  name: string
  courseTitles: string[]
  password: string
  bcc?: string
}

async function sendViaBrevo(to: string, name: string, subject: string, html: string, text: string, bcc?: string) {
  const toList: { email: string; name: string }[] = [{ email: to, name }]
  const bccList = bcc ? [{ email: bcc }] : undefined

  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'accept': 'application/json',
      'api-key': BREVO_API_KEY!,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      sender: { name: 'Diana Mascarello', email: 'contato@dianamascarello.com.br' },
      to: toList,
      ...(bccList ? { bcc: bccList } : {}),
      subject,
      htmlContent: html,
      textContent: text,
    }),
  })

  if (!response.ok) {
    const err = await response.json()
    throw new Error(err.message || 'Erro ao enviar via Brevo')
  }

  return await response.json()
}

export async function sendWelcomeEmail({
  to,
  name,
  courseTitles,
  password,
  bcc,
}: WelcomeEmailParams) {
  try {
    const firstName = name.split(' ')[0]

    const coursesList = courseTitles.length > 0
      ? courseTitles.map(title => `<li style="margin: 6px 0; color: #555;">${title}</li>`).join('')
      : '<li style="margin: 6px 0; color: #555;">seu novo curso</li>'

    const coursesListText = courseTitles.length > 0
      ? courseTitles.map(title => `  - ${title}`).join('\n')
      : '  - seu novo curso'

    // O formulário de oração é enviado apenas para os produtos de Oração Profética.
    // Cada produto tem o seu próprio link e copy:
    //  - Futuro Marido (mulheres): oração pelo futuro marido
    //  - Futura Esposa (homens): oração pela futura esposa
    // Os demais produtos recebem somente os dados de acesso e o site.
    const titlesLower = courseTitles.map(t => t.toLowerCase())
    const prayerForm = titlesLower.some(t => t.includes('futuro marido'))
      ? {
          link: 'https://form.respondi.app/csO1877y',
          intro: 'Preencha o formulário para receber a sua oração pelo seu futuro marido diretamente no seu e-mail. Não esqueça de acessar a Área de Membros — lá você encontra conteúdos exclusivos que vão te ajudar na sua jornada espiritual e te levar para o próximo nível!',
        }
      : titlesLower.some(t => t.includes('futura esposa'))
      ? {
          link: 'https://form.respondi.app/UYwTbcTf',
          intro: 'Preencha o formulário para receber a sua oração pela sua futura esposa diretamente no seu e-mail. Não esqueça de acessar a Área de Membros — lá você encontra conteúdos exclusivos que vão te ajudar na sua jornada espiritual e te levar para o próximo nível!',
        }
      : null
    const includePrayerForm = prayerForm !== null

    const subject = `${firstName}, sua conta na Área de Membros foi ativada`

    const prayerFormText = `RECEBA A SUA ORAÇÃO:
${prayerForm?.intro ?? ''}

Link do formulário:
${prayerForm?.link ?? ''}

---

`

    const textContent = `Olá, ${firstName}!

Sua compra foi confirmada — que alegria ter você aqui!

${includePrayerForm ? prayerFormText : ''}CURSOS LIBERADOS:
${coursesListText}

SEUS DADOS DE ACESSO:
  Site:  https://areamembros.dianamascarello.com.br
  Email: ${to}
  Senha: ${password}

Clique aqui para acessar agora:
https://areamembros.dianamascarello.com.br/auth/login

Dica: após entrar, recomendamos alterar sua senha em Configurações > Alterar Senha.

Qualquer dúvida, responda este e-mail.

Com carinho,
Diana Mascarello

---
Você está recebendo este e-mail porque realizou uma compra.
Para não receber mais, envie um e-mail para contato@dianamascarello.com.br com o assunto "Descadastrar".
`

    const htmlContent = `<!DOCTYPE html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Seu acesso esta pronto</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f5f0eb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;">
    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f5f0eb;">
      <tr>
        <td align="center" style="padding:32px 16px;">
          <table width="600" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:10px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.07);">

            <!-- Header -->
            <tr>
              <td style="background:#c9a96e;padding:36px 40px;text-align:center;">
                <p style="margin:0;font-size:13px;color:rgba(255,255,255,0.85);letter-spacing:2px;text-transform:uppercase;font-weight:600;">Área de Membros</p>
                <h1 style="margin:10px 0 0 0;font-size:26px;font-weight:700;color:#ffffff;">Diana Mascarello</h1>
              </td>
            </tr>

            <!-- Body -->
            <tr>
              <td style="padding:40px 40px 32px 40px;">
                <p style="margin:0 0 8px 0;font-size:22px;font-weight:700;color:#2d2d2d;">Olá, ${firstName}!</p>
                <p style="margin:0 0 28px 0;font-size:15px;color:#666;">Sua compra foi confirmada — que alegria ter você aqui!</p>
${includePrayerForm ? `
                <!-- Formulário de Oração -->
                <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#fdf6ec;border-left:4px solid #c9a96e;border-radius:0 6px 6px 0;margin-bottom:20px;">
                  <tr>
                    <td style="padding:20px 24px;">
                      <p style="margin:0 0 6px 0;font-size:13px;font-weight:700;color:#c9a96e;text-transform:uppercase;letter-spacing:1px;">Receba a sua oração</p>
                      <p style="margin:0 0 16px 0;font-size:15px;color:#555;line-height:1.6;">
                        ${prayerForm?.intro ?? ''}
                      </p>
                      <a href="${prayerForm?.link ?? '#'}"
                         style="display:inline-block;background:#c9a96e;color:#ffffff;text-decoration:none;padding:12px 28px;border-radius:6px;font-size:15px;font-weight:700;">
                        Preencher o Formulário
                      </a>
                    </td>
                  </tr>
                </table>

                <!-- Divisor -->
                <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:24px;">
                  <tr>
                    <td style="border-top:1px solid #f0e8da;"></td>
                  </tr>
                </table>
` : ''}
                <!-- Cursos -->
                <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f9f4ee;border:1px solid #e8d9c4;border-radius:8px;margin-bottom:20px;">
                  <tr>
                    <td style="padding:16px 20px;">
                      <p style="margin:0 0 10px 0;font-size:13px;font-weight:700;color:#c9a96e;text-transform:uppercase;letter-spacing:1px;">Curso(s) liberado(s)</p>
                      <ul style="margin:0;padding-left:18px;">
                        ${coursesList}
                      </ul>
                    </td>
                  </tr>
                </table>

                <p style="margin:0 0 14px 0;font-size:15px;color:#444;font-weight:600;">Seus dados de acesso:</p>

                <!-- Credenciais -->
                <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f9f4ee;border:1px solid #e8d9c4;border-radius:8px;margin-bottom:28px;">
                  <tr>
                    <td style="padding:20px 24px;">
                      <table width="100%" cellpadding="0" cellspacing="0" border="0">
                        <tr>
                          <td style="padding:6px 0;font-size:14px;">
                            <span style="color:#999;display:inline-block;width:55px;">Site</span>
                            <span style="color:#333;font-weight:600;">areamembros.dianamascarello.com.br</span>
                          </td>
                        </tr>
                        <tr>
                          <td style="padding:6px 0;font-size:14px;border-top:1px solid #f0e8da;">
                            <span style="color:#999;display:inline-block;width:55px;">Email</span>
                            <span style="color:#333;font-weight:600;">${to}</span>
                          </td>
                        </tr>
                        <tr>
                          <td style="padding:6px 0;font-size:14px;border-top:1px solid #f0e8da;">
                            <span style="color:#999;display:inline-block;width:55px;">Senha</span>
                            <span style="color:#333;font-weight:700;font-family:monospace;font-size:15px;">${password}</span>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                </table>

                <!-- Botao -->
                <table width="100%" cellpadding="0" cellspacing="0" border="0">
                  <tr>
                    <td align="center" style="padding-bottom:28px;">
                      <a href="https://areamembros.dianamascarello.com.br/auth/login"
                         style="display:inline-block;background:#c9a96e;color:#ffffff;text-decoration:none;padding:14px 40px;border-radius:6px;font-size:16px;font-weight:700;">
                        Acessar Agora
                      </a>
                    </td>
                  </tr>
                </table>

                <!-- Dica -->
                <table width="100%" cellpadding="0" cellspacing="0" border="0">
                  <tr>
                    <td style="background:#fafafa;border:1px solid #efefef;border-radius:6px;padding:14px 16px;">
                      <p style="margin:0;font-size:13px;color:#888;"><strong>Dica:</strong> após o primeiro acesso, recomendamos alterar sua senha em <strong>Configurações &gt; Alterar Senha</strong>.</p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Footer -->
            <tr>
              <td style="background:#f9f6f2;border-top:1px solid #f0ebe5;padding:20px 40px;text-align:center;">
                <p style="margin:0 0 6px 0;font-size:13px;color:#aaa;">Diana Mascarello — Todos os direitos reservados</p>
                <p style="margin:0;font-size:12px;color:#bbb;">
                  Você recebeu este e-mail porque realizou uma compra.<br>
                  <a href="mailto:contato@dianamascarello.com.br?subject=Descadastrar" style="color:#bbb;">Cancelar recebimento</a>
                </p>
              </td>
            </tr>

          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`

    // Provedor principal: Brevo
    if (BREVO_API_KEY) {
      try {
        await sendViaBrevo(to, name, subject, htmlContent, textContent, bcc)
        console.log('✅ Email enviado via Brevo para:', to)
        return { success: true }
      } catch (brevoError) {
        console.warn('⚠️  Brevo falhou, tentando Resend...', brevoError)
      }
    }

    // Fallback: Resend
    if (!resend) throw new Error('Nenhum provedor de email configurado')
    const { data, error } = await resend.emails.send({
      from: 'Diana Mascarello <contato@dianamascarello.com.br>',
      to: [to],
      subject,
      headers: {
        'List-Unsubscribe': '<mailto:contato@dianamascarello.com.br?subject=Descadastrar>',
        'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
      },
      text: textContent,
      html: htmlContent,
    })

    if (error) {
      console.error('❌ Erro ao enviar email:', error)
      throw error
    }

    console.log('✅ Email enviado via Resend para:', to)
    return { success: true, data }
  } catch (error) {
    console.error('❌ Falha ao enviar email de boas-vindas:', error)
    return { success: false, error }
  }
}

interface UpsellEmailParams {
  to: string
  name: string
  bcc?: string
}

/**
 * Email de upsell do Metodo 21 — enviado apos a compra da Oracao Profetica.
 * A VSL faz a venda, entao o email nao menciona preco: o unico objetivo e o clique.
 */
export async function sendUpsellMetodo21({ to, name, bcc }: UpsellEmailParams) {
  try {
    const firstName = (name || to).split(' ')[0]
    const link = 'https://metodo21.dianamascarello.com.br/'
    const subject = `${firstName}, tem algo que eu preciso te mostrar`

    const textContent = `Ola, ${firstName}!

Que alegria ter voce com a gente.

Antes de voce comecar, eu gravei um video explicando o proximo passo depois da Oracao Profetica — algo que vai te ajudar a transformar o que voce aprendeu em pratica diaria, durante 21 dias.

Assista aqui: ${link}

Com carinho,
Diana Mascarello

---
Voce recebeu este email porque realizou uma compra.
Cancelar recebimento: contato@dianamascarello.com.br`

    const htmlContent = `<!DOCTYPE html>
<html lang="pt-BR">
  <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
  <body style="margin:0;padding:0;background-color:#f5f0eb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;">
    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f5f0eb;">
      <tr>
        <td align="center" style="padding:32px 16px;">
          <table width="600" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:10px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.07);">

            <tr>
              <td style="background:#c9a96e;padding:36px 40px;text-align:center;">
                <p style="margin:0;font-size:13px;color:rgba(255,255,255,0.85);letter-spacing:2px;text-transform:uppercase;font-weight:600;">Area de Membros</p>
                <h1 style="margin:10px 0 0 0;font-size:26px;font-weight:700;color:#ffffff;">Diana Mascarello</h1>
              </td>
            </tr>

            <tr>
              <td style="padding:40px 40px 32px 40px;">
                <p style="margin:0 0 8px 0;font-size:22px;font-weight:700;color:#2d2d2d;">Ola, ${firstName}!</p>
                <p style="margin:0 0 20px 0;font-size:15px;color:#666;line-height:1.6;">Que alegria ter voce com a gente. Antes de voce comecar, eu gravei um video curto explicando o proximo passo depois da Oracao Profetica.</p>
                <p style="margin:0 0 28px 0;font-size:15px;color:#666;line-height:1.6;">E sobre como transformar o que voce vai aprender em pratica diaria — durante <strong style="color:#444;">21 dias</strong>.</p>

                <table width="100%" cellpadding="0" cellspacing="0" border="0">
                  <tr>
                    <td align="center" style="padding-bottom:28px;">
                      <a href="${link}" style="display:inline-block;background:#c9a96e;color:#ffffff;text-decoration:none;padding:16px 44px;border-radius:6px;font-size:16px;font-weight:700;">Assistir ao video</a>
                    </td>
                  </tr>
                </table>

                <table width="100%" cellpadding="0" cellspacing="0" border="0">
                  <tr>
                    <td style="background:#fafafa;border:1px solid #efefef;border-radius:6px;padding:14px 16px;">
                      <p style="margin:0;font-size:13px;color:#888;line-height:1.6;">Se o botao nao funcionar, copie e cole este endereco no seu navegador:<br><span style="color:#c9a96e;word-break:break-all;">${link}</span></p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <tr>
              <td style="background:#f9f6f2;border-top:1px solid #f0ebe5;padding:20px 40px;text-align:center;">
                <p style="margin:0 0 6px 0;font-size:13px;color:#aaa;">Diana Mascarello — Todos os direitos reservados</p>
                <p style="margin:0;font-size:12px;color:#bbb;">Voce recebeu este email porque realizou uma compra.<br><a href="mailto:contato@dianamascarello.com.br?subject=Descadastrar" style="color:#bbb;">Cancelar recebimento</a></p>
              </td>
            </tr>

          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`

    // Provedor principal: Brevo
    if (BREVO_API_KEY) {
      try {
        await sendViaBrevo(to, name, subject, htmlContent, textContent, bcc)
        console.log('✅ Upsell Metodo 21 enviado via Brevo para:', to)
        return { success: true }
      } catch (brevoError) {
        console.warn('⚠️  Brevo falhou, tentando Resend...', brevoError)
      }
    }

    // Fallback: Resend
    if (!resend) throw new Error('Nenhum provedor de email configurado')
    const { data, error } = await resend.emails.send({
      from: 'Diana Mascarello <contato@dianamascarello.com.br>',
      to: [to],
      subject,
      headers: {
        'List-Unsubscribe': '<mailto:contato@dianamascarello.com.br?subject=Descadastrar>',
        'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
      },
      text: textContent,
      html: htmlContent,
    })

    if (error) {
      console.error('❌ Erro ao enviar upsell:', error)
      throw error
    }

    console.log('✅ Upsell Metodo 21 enviado via Resend para:', to)
    return { success: true, data }
  } catch (error) {
    console.error('❌ Falha ao enviar upsell Metodo 21:', error)
    return { success: false, error }
  }
}
