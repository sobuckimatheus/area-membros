import prisma from '../lib/prisma'

const VERSES: { reference: string; text: string }[] = [
  { reference: 'Rute 1:16', text: 'Aonde quer que fores irei eu e, onde quer que pousares, ali pousarei eu; o teu povo é o meu povo, o teu Deus é o meu Deus.' },
  { reference: 'Provérbios 31:25', text: 'Reveste-se de força e dignidade e, bem-humorada, encara o futuro.' },
  { reference: 'Jeremias 29:11', text: 'Porque eu bem sei os planos que tenho a vosso respeito, diz o Senhor; planos de paz e não de mal, para vos dar um futuro e uma esperança.' },
  { reference: 'Salmos 37:4', text: 'Agrada-te do Senhor, e ele satisfará os desejos do teu coração.' },
  { reference: 'Isaías 40:31', text: 'Mas os que esperam no Senhor renovarão as suas forças; subirão com asas como águias; correrão e não se cansarão.' },
  { reference: 'Filipenses 4:13', text: 'Tudo posso naquele que me fortalece.' },
  { reference: 'Salmos 46:5', text: 'Deus está no meio dela; não será abalada; Deus a ajudará desde a alva da manhã.' },
  { reference: 'Provérbios 3:5', text: 'Confia no Senhor de todo o teu coração e não te estribes no teu próprio entendimento.' },
  { reference: 'Cântico dos Cânticos 2:11-12', text: 'Porque eis que passou o inverno; a chuva cessou e se foi. Aparecem as flores na terra, chegou o tempo de cantar.' },
  { reference: 'Salmos 139:14', text: 'Eu te louvo, porque de um modo assombroso e tão maravilhoso fui formado.' },
  { reference: 'Romanos 8:28', text: 'Sabemos que todas as coisas cooperam para o bem daqueles que amam a Deus.' },
  { reference: 'Eclesiastes 3:11', text: 'Tudo fez Deus formoso no seu devido tempo.' },
  { reference: 'Isaías 43:19', text: 'Eis que faço coisa nova, que está saindo à luz; porventura não o percebeis?' },
  { reference: 'Salmos 27:14', text: 'Espera no Senhor, tem bom ânimo, e fortifique-se o teu coração; espera, pois, no Senhor.' },
  { reference: 'Sofonias 3:17', text: 'O Senhor, teu Deus, está no meio de ti, poderoso para salvar; ele se deleitará em ti com alegria.' },
  { reference: '2 Coríntios 5:17', text: 'Se alguém está em Cristo, nova criatura é; as coisas antigas já passaram; eis que se fizeram novas.' },
  { reference: 'Josué 1:9', text: 'Sê forte e corajoso; não temas, nem te espantes, porque o Senhor, teu Deus, é contigo por onde quer que andares.' },
  { reference: 'Provérbios 4:23', text: 'Sobre tudo o que se deve guardar, guarda o teu coração, porque dele procedem as fontes da vida.' },
  { reference: 'Isaías 41:10', text: 'Não temas, porque eu sou contigo; não te assombres, porque eu sou o teu Deus; eu te fortaleço, e te ajudo.' },
  { reference: 'Salmos 30:5', text: 'O choro pode durar uma noite, mas a alegria vem pela manhã.' },
  { reference: 'Mateus 6:33', text: 'Buscai, pois, em primeiro lugar, o seu reino e a sua justiça, e todas estas coisas vos serão acrescentadas.' },
  { reference: 'Salmos 121:1-2', text: 'Elevo os olhos para os montes: de onde me vem o socorro? O meu socorro vem do Senhor, que fez o céu e a terra.' },
  { reference: 'Gálatas 6:9', text: 'E não nos cansemos de fazer o bem, porque a seu tempo ceifaremos, se não desfalecermos.' },
  { reference: 'Salmos 91:1', text: 'Aquele que habita no esconderijo do Altíssimo e descansa à sombra do Onipotente.' },
]

async function main() {
  const tenant = await prisma.tenant.findFirst({ where: { slug: 'demo' } })
  if (!tenant) return console.log('tenant não encontrado')

  const existing = await prisma.devotional.count({ where: { tenantId: tenant.id } })
  if (existing > 0) {
    console.log(`Já existem ${existing} devocionais — seed ignorado.`)
    return
  }

  let order = 1
  for (const v of VERSES) {
    await prisma.devotional.create({
      data: { tenantId: tenant.id, reference: v.reference, text: v.text, order: order++ },
    })
  }
  console.log(`✅ ${VERSES.length} versículos criados.`)
}

main().catch(console.error).finally(() => prisma.$disconnect())
