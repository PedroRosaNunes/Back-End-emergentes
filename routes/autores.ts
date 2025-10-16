import { PrismaClient } from '@prisma/client'
import { Router } from 'express'
import { z } from 'zod'

const prisma = new PrismaClient()

const router = Router()

const autorSchema = z.object({
  nome: z.string().min(3,
    { message: "nome deve possuir, no mínimo, 3 caracteres" })
})

router.get("/", async (req, res) => {
  try {
    const autores = await prisma.autor.findMany()
    res.status(200).json(autores)
  } catch (error) {
    res.status(500).json({ erro: error })
  }
})

router.post("/", async (req, res) => {

  const valida = autorSchema.safeParse(req.body)
  if (!valida.success) {
    res.status(400).json({ erro: valida.error })
    return
  }

  const { nome } = valida.data

  try {
    const autor = await prisma.autor.create({
      data: { nome }
    })
    res.status(201).json(autor)
  } catch (error) {
    res.status(400).json({ error })
  }
})

router.delete("/:id", async (req, res) => {
  const { id } = req.params

  try {
    const autor = await prisma.autor.delete({
      where: { id: Number(id) }
    })
    res.status(200).json(autor)
  } catch (error) {
    res.status(400).json({ erro: error })
  }
})

router.put("/:id", async (req, res) => {
  const { id } = req.params

  const valida = autorSchema.safeParse(req.body)
  if (!valida.success) {
    res.status(400).json({ erro: valida.error })
    return
  }

  const { nome } = valida.data

  try {
    const autor = await prisma.autor.update({
      where: { id: Number(id) },
      data: { nome }
    })
    res.status(200).json(autor)
  } catch (error) {
    res.status(400).json({ error })
  }
})

export default router
