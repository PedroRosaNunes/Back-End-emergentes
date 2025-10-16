import { PrismaClient } from "@prisma/client"
import { Router } from "express"
import { z } from 'zod'
import nodemailer from 'nodemailer'

const prisma = new PrismaClient()
const router = Router()

const transacaoSchema = z.object({
  clienteId: z.string(),
  livroId: z.number(),
  descricao: z.string().min(10,
    { message: "Descrição da Transacao deve possuir, no mínimo, 10 caracteres" }),
})

async function enviaEmail(nome: string, email: string,
  descricao: string, resposta: string) {

// Create a test account or replace with real credentials.
const transporter = nodemailer.createTransport({
  host: "sandbox.smtp.mailtrap.io",
  port: 587,
  secure: false, // true for 465, false for other ports
  auth: {
    user: process.env.MAILTRAP_EMAIL,
    pass: process.env.MAILTRAP_SENHA,
  },
});

  const info = await transporter.sendMail({
    from: 'edeciofernando@gmail.com', // sender address
    to: email, // list of receivers
    subject: "Re: Transacao Ebook Store generica", // Subject line
    text: resposta, // plain text body
    html: `<h3>Estimado Cliente: ${nome}</h3>
           <h3>Proposta: ${descricao}</h3>
           <h3>Resposta da Revenda: ${resposta}</h3>
           <p>Muito obrigado pelo seu contato</p>
           <p>Revenda Herbie</p>`
  });

  console.log("Message sent: %s", info.messageId);
}

router.get("/", async (req, res) => {
  try {
    const transacaos = await prisma.transacao.findMany({
      include: {
        cliente: true,
        livro: {
          include: {
            autor: true
          }
        }
      },
      orderBy: { id: 'desc'}
    })
    res.status(200).json(transacaos)
  } catch (error) {
    res.status(400).json(error)
  }
})

router.post("/", async (req, res) => {

  const valida = transacaoSchema.safeParse(req.body)
  if (!valida.success) {
    res.status(400).json({ erro: valida.error })
    return
  }
  const { clienteId, livroId, descricao } = valida.data

  try {
    const transacao = await prisma.transacao.create({
      data: { clienteId, livroId, descricao },
      include: {
        cliente: true,
        livro: {
          include: {
            autor: true
          }
        }
      }
    })

    // Enviar email de confirmação da proposta
    enviaEmail(
      transacao.cliente.nome,
      transacao.cliente.email,
      descricao,
      `Sua proposta foi recebida com sucesso. Aguarde nossa resposta.`
    )

    res.status(201).json(transacao)
  } catch (error) {
    res.status(400).json(error)
  }
})

router.get("/:clienteId", async (req, res) => {
  const { clienteId } = req.params
  try {
    const transacaos = await prisma.transacao.findMany({
      where: { clienteId },
      include: {
        livro: {
          include: {
            autor: true
          }
        }
      }
    })
    res.status(200).json(transacaos)
  } catch (error) {
    res.status(400).json(error)
  }
})

router.patch("/:id", async (req, res) => {
  const { id } = req.params
  const { resposta } = req.body

  if (!resposta) {
    res.status(400).json({ "erro": "Informe a resposta desta transacao" })
    return
  }

  try {
    const transacao = await prisma.transacao.update({
      where: { id: Number(id) },
      data: { resposta }
    })

    const dados = await prisma.transacao.findUnique({
      where: { id: Number(id) },
      include: {
        cliente: true
      }
    })

    enviaEmail(dados?.cliente.nome as string,
      dados?.cliente.email as string,
      dados?.descricao as string,
      resposta)

    res.status(200).json(transacao)
  } catch (error) {
    res.status(400).json(error)
  }
})

router.delete("/:id", async (req, res) => {
  const { id } = req.params
  try {
    const transacao = await prisma.transacao.delete({
      where: { id: Number(id) }
    })
    res.status(200).json(transacao)
  } catch (error) {
    res.status(400).json(error)
  }
})

export default router
