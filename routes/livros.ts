import { Formatos, PrismaClient } from '@prisma/client'
import { Router } from 'express'
import { z } from 'zod'

import { verificaToken } from '../middewares/verificaToken'

const prisma = new PrismaClient()

const router = Router()

const livroSchema = z.object({
  titulo: z.string().min(2,
    { message: "titulo deve possuir, no mínimo, 2 caracteres" }),
  ano: z.number(),
  preco: z.number(),
  paginas: z.number(),
  foto: z.string(),
  sinopse: z.string().nullable().optional(),
  formato: z.nativeEnum(Formatos).optional(),
  destaque: z.boolean().optional(),
  autorId: z.number(),
  adminId: z.string().uuid()
})

router.get("/", async (req, res) => {
  try {
    const livros = await prisma.livro.findMany({
      where: {
        ativo: true,
      },
      include: {
        autor: true,
      },
      orderBy: {
        id: 'desc'
      }
    })
    res.status(200).json(livros)
  } catch (error) {
    res.status(500).json({ erro: error })
  }
})

router.get("/destaques", async (req, res) => {
  try {
    const livros = await prisma.livro.findMany({
      where: {
        ativo: true,
        destaque: true
      },
      include: {
        autor: true,
      },
      orderBy: {
        id: 'desc'
      }
    })
    res.status(200).json(livros)
  } catch (error) {
    res.status(500).json({ erro: error })
  }
})

router.get("/:id", async (req, res) => {
  const { id } = req.params

  try {
    const livro = await prisma.livro.findFirst({
      where: { id: Number(id) },
      include: {
        autor: true,
      }
    })
    res.status(200).json(livro)
  } catch (error) {
    res.status(500).json({ erro: error })
  }
})

router.post("/", async (req, res) => {

  const valida = livroSchema.safeParse(req.body)
  if (!valida.success) {
    res.status(400).json({ erro: valida.error })
    return
  }

  const { titulo, ano, preco, paginas, foto, sinopse = null,
    destaque = true, formato = 'PDF', autorId, adminId } = valida.data

  try {
    const livro = await prisma.livro.create({
      data: {
        titulo, ano, preco, paginas, foto, sinopse, destaque,
        formato, autorId, adminId
      }
    })
    res.status(201).json(livro)
  } catch (error) {
    res.status(400).json({ error })
  }
})

router.delete("/:id", verificaToken, async (req, res) => {
  const { id } = req.params

  try {
    // const livro = await prisma.livro.delete({
    //   where: { id: Number(id) }
    // })
    const livro = await prisma.livro.update({
      where: { id: Number(id) },
      data: { ativo: false }
    })

    // adminId vem do verificaToken (que acrescenta quando o usuário faz login)
    const adminId = req.userLogadoId as string
    const adminNome = req.userLogadoNome as string

    const descricao = `Exclusão de: ${livro.titulo}`
    const complemento = `Admin: ${adminNome}`

    // registra um log de exclusão de livro
    const log = await prisma.log.create({
      data: { descricao, complemento, adminId }
    })    

    res.status(200).json(livro)
  } catch (error) {
    res.status(400).json({ erro: error })
  }
})

router.put("/:id", async (req, res) => {
  const { id } = req.params

  const valida = livroSchema.safeParse(req.body)
  if (!valida.success) {
    res.status(400).json({ erro: valida.error })
    return
  }

  const { titulo, ano, preco, paginas, foto, sinopse,
    destaque, formato, autorId, adminId } = valida.data

  try {
    const livro = await prisma.livro.update({
      where: { id: Number(id) },
      data: {
        titulo, ano, preco, paginas, foto, sinopse,
        destaque, formato, autorId, adminId
      }
    })
    res.status(200).json(livro)
  } catch (error) {
    res.status(400).json({ error })
  }
})

router.get("/pesquisa/:termo", async (req, res) => {
  const { termo } = req.params

  // tenta converter para número
  const termoNumero = Number(termo)

  // is Not a Number, ou seja, se não é um número: filtra por texto
  if (isNaN(termoNumero)) {
    try {
      const livros = await prisma.livro.findMany({
        include: {
          autor: true,
        },
        where: {
          ativo: true,
          OR: [
            { titulo: { contains: termo, mode: "insensitive" } },
            { autor: { nome: { equals: termo, mode: "insensitive" } } }
          ]
        }
      })
      res.status(200).json(livros)
    } catch (error) {
      res.status(500).json({ erro: error })
    }
  } else {
    if (termoNumero <= 3000) {
      try {
        const livros = await prisma.livro.findMany({
          include: {
            autor: true,
          },
          where: {
            ativo: true,
            ano: termoNumero
          }
        })
        res.status(200).json(livros)
      } catch (error) {
        res.status(500).json({ erro: error })
      }
    } else {
      try {
        const livros = await prisma.livro.findMany({
          include: {
            autor: true,
          },
          where: {
            ativo: true,
            preco: { lte: termoNumero }
          }
        })
        res.status(200).json(livros)
      } catch (error) {
        res.status(500).json({ erro: error })
      }
    }
  }
})

router.patch("/destacar/:id", verificaToken, async (req, res) => {
  const { id } = req.params

  try {
    const livroDestacar = await prisma.livro.findUnique({
      where: { id: Number(id) },
      select: { destaque: true },
    });

    const livro = await prisma.livro.update({
      where: { id: Number(id) },
      data: { destaque: !livroDestacar?.destaque }
    })
    res.status(200).json(livro)
  } catch (error) {
    res.status(400).json(error)
  }
})

export default router
