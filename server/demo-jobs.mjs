import { randomBytes } from "node:crypto";
import { localClock } from "./marketplace.mjs";
import { inTransaction } from "./transaction.mjs";

const examples = [
  {
    titulo: "Garçom para recepção de casamento",
    imagem: "garcom-casamento",
    categoria: "eventos", bairro: "Vila Galvão", referencia: "Lago dos Patos",
    dias: 3, inicio: "16:00", fim: "23:00", valor: "190,00", vagas: 3, experiencia: true,
    atividades: "Preparar as mesas, servir coquetel e recolher louças durante uma recepção.",
  },
  {
    titulo: "Auxiliar de montagem para feira",
    imagem: "montagem-feira",
    categoria: "eventos", bairro: "Centro", referencia: "Praça Tereza Cristina",
    dias: 5, inicio: "08:00", fim: "14:00", valor: "165,00", vagas: 4, experiencia: false,
    atividades: "Organizar mesas e cadeiras, separar material de apoio e auxiliar na montagem de estandes.",
  },
  {
    titulo: "Apoio de credenciamento para congresso",
    imagem: "credenciamento-congresso",
    categoria: "eventos", bairro: "Parque Cecap", referencia: "Terminal Cecap",
    dias: 12, inicio: "07:00", fim: "13:00", valor: "150,00", vagas: 2, experiencia: false,
    atividades: "Conferir inscrições, distribuir materiais e organizar a fila de entrada.",
  },
  {
    titulo: "Auxiliar de cozinha para almoço",
    imagem: "auxiliar-cozinha",
    categoria: "restaurantes", bairro: "Macedo", referencia: "Teatro Adamastor",
    dias: 2, inicio: "09:00", fim: "16:00", valor: "160,00", vagas: 2, experiencia: true,
    atividades: "Separar ingredientes, auxiliar na montagem de pratos e higienizar a bancada no fim do turno.",
  },
  {
    titulo: "Atendente de lanchonete",
    imagem: "atendente-lanchonete",
    categoria: "restaurantes", bairro: "Picanço",
    dias: 6, inicio: "14:00", fim: "21:00", valor: "145,00", vagas: 2, experiencia: false,
    atividades: "Registrar pedidos, entregar bandejas e repor embalagens e insumos no balcão.",
  },
  {
    titulo: "Copeiro para serviço de jantar",
    imagem: "copeiro-jantar",
    categoria: "restaurantes", bairro: "Vila Augusta",
    dias: 10, inicio: "17:00", fim: "23:00", valor: "155,00", vagas: 1, experiencia: true,
    atividades: "Organizar copos e utensílios, apoiar o serviço de bebidas e higienizar a copa.",
  },
  {
    titulo: "Diarista para escritório",
    imagem: "diarista-escritorio",
    categoria: "limpeza", bairro: "Gopoúva", referencia: "Teatro Padre Bento",
    dias: 4, inicio: "08:00", fim: "14:00", valor: "170,00", vagas: 1, experiencia: true,
    atividades: "Limpar estações de trabalho, salas de reunião, copa, banheiros e áreas de circulação.",
  },
  {
    titulo: "Auxiliar de limpeza pós-evento",
    imagem: "limpeza-pos-evento",
    categoria: "limpeza", bairro: "Ponte Grande",
    dias: 9, inicio: "18:00", fim: "23:30", valor: "175,00", vagas: 3, experiencia: false,
    atividades: "Recolher resíduos e limpar piso, sanitários e áreas comuns de um salão.",
  },
  {
    titulo: "Auxiliar de higienização comercial",
    imagem: "higienizacao-comercial",
    categoria: "limpeza", bairro: "Bonsucesso",
    dias: 14, inicio: "07:30", fim: "14:30", valor: "165,00", vagas: 2, experiencia: true,
    atividades: "Higienizar a área de atendimento, repor materiais nos sanitários e organizar a coleta de resíduos.",
  },
  {
    titulo: "Apoio de bar para festa",
    imagem: "bar-evento",
    categoria: "eventos", bairro: "Picanço",
    dias: 1, inicio: "18:00", fim: "23:00", valor: "185,00", vagas: 2, experiencia: true,
    atividades: "Preparar bebidas, repor gelo e frutas e organizar a estação de atendimento.",
  },
  {
    titulo: "Barista para turno de brunch",
    imagem: "barista-brunch",
    categoria: "restaurantes", bairro: "Centro", referencia: "Praça Tereza Cristina",
    dias: 4, inicio: "07:30", fim: "14:00", valor: "170,00", vagas: 1, experiencia: true,
    atividades: "Preparar cafés e bebidas com leite, atender no balcão e higienizar a máquina ao fim do turno.",
  },
  {
    titulo: "Auxiliar de limpeza de condomínio",
    imagem: "limpeza-condominio",
    categoria: "limpeza", bairro: "Gopoúva", referencia: "Teatro Padre Bento",
    dias: 8, inicio: "08:00", fim: "14:00", valor: "155,00", vagas: 2, experiencia: false,
    atividades: "Limpar o hall, os elevadores e as áreas comuns de um condomínio residencial.",
  },
  {
    titulo: "Auxiliar de montagem de palco",
    imagem: "apoio-palco",
    categoria: "eventos", bairro: "Ponte Grande",
    dias: 13, inicio: "10:00", fim: "17:00", valor: "200,00", vagas: 3, experiencia: true,
    atividades: "Organizar o material de palco e apoiar a montagem sob orientação da equipe técnica.",
  },
  {
    titulo: "Auxiliar de buffet no almoço",
    imagem: "auxiliar-buffet",
    categoria: "restaurantes", bairro: "Parque Cecap", referencia: "Terminal Cecap",
    dias: 16, inicio: "10:00", fim: "16:00", valor: "160,00", vagas: 2, experiencia: false,
    atividades: "Repor as bandejas do bufê, conferir as temperaturas e organizar a bancada de atendimento.",
  },
  {
    titulo: "Auxiliar de limpeza de cozinha",
    imagem: "limpeza-cozinha",
    categoria: "limpeza", bairro: "Bonsucesso",
    dias: 19, inicio: "17:00", fim: "22:30", valor: "170,00", vagas: 2, experiencia: true,
    atividades: "Higienizar bancadas, equipamentos e pisos de uma cozinha comercial após o expediente.",
  },
  {
    titulo: "Apoio de organização para aniversário",
    imagem: "organizador-festa",
    categoria: "eventos", bairro: "Vila Galvão", referencia: "Lago dos Patos",
    dias: 22, inicio: "13:00", fim: "19:00", valor: "155,00", vagas: 3, experiencia: false,
    atividades: "Organizar o salão, distribuir lembranças e apoiar a equipe antes da chegada dos convidados.",
  },
  {
    titulo: "Atendente de pizzaria",
    imagem: "atendente-pizzaria",
    categoria: "restaurantes", bairro: "Jardim Maia", referencia: "Bosque Maia",
    dias: 26, inicio: "17:00", fim: "23:30", valor: "175,00", vagas: 2, experiencia: true,
    atividades: "Receber pedidos, servir pizzas e bebidas e reorganizar as mesas entre atendimentos.",
  },
  {
    titulo: "Diarista para limpeza pós-reforma",
    imagem: "limpeza-pos-reforma",
    categoria: "limpeza", bairro: "Macedo", referencia: "Teatro Adamastor",
    dias: 30, inicio: "08:30", fim: "15:30", valor: "190,00", vagas: 2, experiencia: true,
    atividades: "Aspirar o pó fino, remover resíduos leves e limpar superfícies após uma reforma comercial.",
  },
];

const email = "vagas-ficticias@trampoja.invalid";
const companyName = "Vagas fictícias Trampo Já";

export function seedDemoJobs(database, publishJob) {
  const today = Date.parse(localClock().slice(0, 10));
  return inTransaction(database, () => {
    database.prepare(`
      INSERT INTO contas (nome, email, perfil, empresa, senha_salt, senha_chave)
      VALUES (?, ?, 'empresa', ?, ?, ?) ON CONFLICT (email) DO NOTHING
    `).run(companyName, email, companyName, randomBytes(16), randomBytes(64));
    const owner = database.prepare("SELECT id, perfil, empresa FROM contas WHERE email = ?").get(email);
    if (owner.perfil !== "empresa" || owner.empresa !== companyName) {
      throw new Error("O cadastro reservado para as vagas fictícias já está em uso.");
    }

    const existingJob = database.prepare("SELECT id FROM vagas WHERE empresa_id = ? AND titulo = ?");
    const addPhoto = database.prepare("UPDATE vagas SET imagem = ? WHERE id = ? AND imagem IS NOT ?");
    let inserted = 0;
    let linked = 0;
    for (const { dias, referencia, atividades, imagem, ...example } of examples) {
      let jobId = existingJob.get(owner.id, example.titulo)?.id;
      if (jobId === undefined) {
        jobId = publishJob(owner.id, {
          ...example,
          data: new Date(today + dias * 86_400_000).toISOString().slice(0, 10),
          endereco: `Vaga fictícia em ${example.bairro}, Guarulhos. Sem endereço de comparecimento.`,
          descricao: `${atividades}${referencia ? ` Referência no bairro: ${referencia}.` : ""}`,
        });
        inserted += 1;
      }
      const photo = `/assets/vagas/${imagem}.jpg`;
      linked += Number(addPhoto.run(photo, jobId, photo).changes);
    }
    return { inserted, linked, total: examples.length };
  });
}
