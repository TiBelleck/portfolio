"""Gera base fictícia de pós-venda automotivo para praticar Power BI."""
import random
from datetime import date, timedelta

import pandas as pd

random.seed(42)

cidades = [
    (1, "São Paulo", "SP"), (2, "Guarulhos", "SP"), (3, "Osasco", "SP"),
    (4, "Santo André", "SP"), (5, "São Bernardo do Campo", "SP"),
    (6, "Barueri", "SP"), (7, "Campinas", "SP"), (8, "Mogi das Cruzes", "SP"),
]
dCidade = pd.DataFrame(cidades, columns=["id_cidade", "cidade", "uf"])

consultores = ["Ana Souza", "Bruno Lima", "Carla Mendes", "Diego Rocha", "Eduarda Pires"]
dConsultor = pd.DataFrame({"id_consultor": range(1, 6), "consultor": consultores})

servicos = [
    # id, servico, categoria, dias_prazo, mao_obra_media, pecas_media
    (1, "Revisão 10 mil km", "Revisão", 1, 180, 250),
    (2, "Revisão 20 mil km", "Revisão", 1, 220, 380),
    (3, "Troca de pastilhas de freio", "Freios", 1, 120, 280),
    (4, "Troca de discos de freio", "Freios", 2, 200, 650),
    (5, "Alinhamento e balanceamento", "Suspensão", 1, 140, 0),
    (6, "Troca de amortecedores", "Suspensão", 2, 300, 1200),
    (7, "Troca de embreagem", "Transmissão", 3, 550, 1400),
    (8, "Diagnóstico de injeção eletrônica", "Elétrica", 2, 250, 300),
    (9, "Troca de bateria", "Elétrica", 1, 60, 520),
    (10, "Higienização do ar-condicionado", "Ar-condicionado", 1, 150, 90),
    (11, "Recarga de gás do ar-condicionado", "Ar-condicionado", 1, 200, 160),
    (12, "Funilaria e pintura (para-choque)", "Funilaria", 5, 900, 700),
]
dServico = pd.DataFrame(
    [s[:4] for s in servicos],
    columns=["id_servico", "servico", "categoria", "prazo_padrao_dias"],
)

modelos = [
    ("Chevrolet", "Onix"), ("Hyundai", "HB20"), ("Fiat", "Argo"), ("Volkswagen", "Polo"),
    ("Fiat", "Mobi"), ("Renault", "Kwid"), ("Toyota", "Corolla"), ("Honda", "Civic"),
    ("Jeep", "Renegade"), ("Volkswagen", "T-Cross"), ("Nissan", "Kicks"), ("Fiat", "Toro"),
]
dVeiculo = pd.DataFrame(
    [(i + 1, m, mo) for i, (m, mo) in enumerate(modelos)],
    columns=["id_veiculo", "marca", "modelo"],
)

nomes = ["Lucas", "Mariana", "Pedro", "Juliana", "Rafael", "Camila", "Felipe", "Beatriz",
         "Gustavo", "Larissa", "Thiago", "Fernanda", "Rodrigo", "Patrícia", "André", "Aline"]
sobrenomes = ["Silva", "Santos", "Oliveira", "Souza", "Pereira", "Costa", "Almeida",
              "Ferreira", "Ribeiro", "Carvalho", "Gomes", "Martins"]
clientes = []
for i in range(1, 401):
    clientes.append((i, f"{random.choice(nomes)} {random.choice(sobrenomes)}",
                     random.choices([c[0] for c in cidades], weights=[40, 10, 9, 8, 8, 6, 12, 7])[0]))
dCliente = pd.DataFrame(clientes, columns=["id_cliente", "cliente", "id_cidade"])

inicio, fim = date(2024, 1, 1), date(2025, 12, 31)
linhas = []
os_id = 10000
d = inicio
while d <= fim:
    if d.weekday() < 6:  # oficina abre de segunda a sábado
        base = 7 if d.weekday() < 5 else 3
        sazonal = 1.25 if d.month in (1, 7, 12) else 1.0  # férias = mais revisão
        crescimento = 1.15 if d.year == 2025 else 1.0
        for _ in range(max(0, int(random.gauss(base * sazonal * crescimento, 2)))):
            os_id += 1
            s = random.choices(servicos, weights=[14, 10, 12, 5, 13, 5, 3, 7, 8, 9, 6, 3])[0]
            prometida = d + timedelta(days=s[3])
            # atraso: maioria no prazo, algumas atrasam (mais em serviços longos)
            atraso = 0
            r = random.random()
            if r < 0.10 + 0.03 * s[3]:
                atraso = random.choice([1, 1, 2, 3, 5])
            elif r > 0.93:
                atraso = -1 if s[3] > 1 else 0
            entrega = prometida + timedelta(days=atraso)
            mao = round(max(40, random.gauss(s[4], s[4] * 0.15)), 2)
            pecas = round(max(0, random.gauss(s[5], s[5] * 0.2)), 2) if s[5] else 0.0
            # pedido completo (sem peça faltando) para o OTIF
            completo = "Sim" if random.random() > 0.06 else "Não"
            nota = random.choices([5, 4, 3, 2, 1], weights=[55, 27, 10, 5, 3])[0]
            if atraso > 0:
                nota = max(1, nota - random.choice([0, 1, 1, 2]))
            retorno = "Sim" if random.random() < 0.04 else "Não"
            linhas.append({
                "id_os": os_id,
                "data_abertura": d,
                "data_prometida": prometida,
                "data_entrega": entrega,
                "id_cliente": random.randint(1, 400),
                "id_veiculo": random.randint(1, len(modelos)),
                "id_servico": s[0],
                "id_consultor": random.randint(1, 5),
                "valor_mao_de_obra": mao,
                "valor_pecas": pecas,
                "servico_completo": completo,
                "nota_satisfacao": nota,
                "retorno_garantia": retorno,
            })
    d += timedelta(days=1)

fOS = pd.DataFrame(linhas)

with pd.ExcelWriter("base_oficina_posvenda.xlsx", engine="openpyxl") as w:
    fOS.to_excel(w, sheet_name="fOrdensServico", index=False)
    dCliente.to_excel(w, sheet_name="dCliente", index=False)
    dCidade.to_excel(w, sheet_name="dCidade", index=False)
    dServico.to_excel(w, sheet_name="dServico", index=False)
    dVeiculo.to_excel(w, sheet_name="dVeiculo", index=False)
    dConsultor.to_excel(w, sheet_name="dConsultor", index=False)
    ws_auto = w.book
    for ws in ws_auto.worksheets:
        for col in ws.columns:
            ws.column_dimensions[col[0].column_letter].width = max(12, len(str(col[0].value)) + 4)

fOS["fat"] = fOS.valor_mao_de_obra + fOS.valor_pecas
fOS["no_prazo"] = fOS.data_entrega <= fOS.data_prometida
fOS["ano"] = pd.to_datetime(fOS.data_abertura).dt.year
print(len(fOS), "OS")
print(fOS.groupby("ano").agg(os=("id_os", "count"), fat=("fat", "sum"),
                             ontime=("no_prazo", "mean"), nota=("nota_satisfacao", "mean")).round(3))
otif = (fOS.no_prazo & (fOS.servico_completo == "Sim")).mean()
print("OTIF geral", round(otif, 3))
