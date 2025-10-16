import { PrismaClient } from "@prisma/client"
import { Router } from "express"

const prisma = new PrismaClient()
const router = Router()

router.get("/gerais", async (req, res) => {
  try {
    const clientes = await prisma.cliente.count()
    const livros = await prisma.livro.count()
    res.status(200).json({ clientes, livros })
  } catch (error) {
    res.status(400).json(error)
  }
})

type AutorGroupByNome = {
  nome: string
  _count: {
    livros: number
  }
}

router.get("/livrosAutor", async (req, res) => {
  try {
    const autores = await prisma.autor.findMany({
      select: {
        nome: true,
        _count: {
          select: { livros: true }
        }
      }
    })

    const autores2 = autores
        .filter((item: AutorGroupByNome) => item._count.livros > 0)
        .map((item: AutorGroupByNome) => ({
            autor: item.nome,
            num: item._count.livros
        }))
    res.status(200).json(autores2)
  } catch (error) {
    res.status(400).json(error)
  }
})

type ClienteGroupByCidade = {
  cidade: string
  _count: {
    cidade: number
  }
}

router.get("/clientesCidade", async (req, res) => {
  try {
    const clientes = await prisma.cliente.groupBy({
      by: ['cidade'],
      _count: {
        cidade: true,
      },
    })

    const clientes2 = clientes.map((cliente: ClienteGroupByCidade) => ({
      cidade: cliente.cidade,
      num: cliente._count.cidade
    }))

    res.status(200).json(clientes2)
  } catch (error) {
    res.status(400).json(error)
  }
})

export default router
