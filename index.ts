import express from 'express'
import cors from 'cors'

import 'dotenv/config'

import routesAutores from './routes/autores'
import routesLivros from './routes/livros'
import routesLogin from './routes/login'
import routesClientes from './routes/clientes'
import routesTransacoes from './routes/transacaos'
import routesDashboard from './routes/dashboard'
import routesAdminLogin from './routes/adminLogin'
import routesAdmins from './routes/admins'

const app = express()
const port = 3000

app.use(express.json())
app.use(cors())

app.use("/autores", routesAutores)
app.use("/livros", routesLivros)
app.use("/transacaos", routesTransacoes)
app.use("/clientes/login", routesLogin)
app.use("/clientes", routesClientes)
app.use("/dashboard", routesDashboard)
app.use("/admins/login", routesAdminLogin)
app.use("/admins", routesAdmins)


app.get('/', (req, res) => {
  res.send('API: E-Book Store')
})

app.listen(port, () => {
  console.log(`Servidor rodando na porta: ${port}`)
})