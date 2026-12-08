const btnL = document.getElementById("btnlimpar");
const result = document.getElementById("resultado");
const form = document.getElementById("cityForm");

const campos = ["temperatura", "umidade", "vento", "nebulosidade"];

function limparResultados() {
    campos.forEach(id => document.getElementById(id).value = "");
    result.textContent = "";
}

async function buscarJSON(url) {
    const resposta = await fetch(url);
    const dados = await resposta.json();

    if (!resposta.ok) {
        throw new Error(dados.reason || "Erro ao consultar o clima.");
    }

    return dados;
}

function media(valores) {
    const validos = valores.filter(valor => valor !== null);

    if (validos.length === 0) {
        return null;
    }

    return validos.reduce((total, valor) => total + valor, 0) / validos.length;
}

function mostrar(id, valor, unidade) {
    document.getElementById(id).value =
        valor === null ? "Sem dados" : valor.toFixed(1) + " " + unidade;
}

form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const cidade = document.getElementById("cityInput").value.trim();
    const dataEscolhida = document.getElementById("diaInput").value;

    if (cidade === "" || dataEscolhida === "") {
        alert("Preencha a cidade e a data!");
        return;
    }

    const dataConsulta = new Date(dataEscolhida + "T00:00:00");

    if (dataConsulta >= new Date(new Date().toDateString())) {
        alert("Escolha uma data passada!");
        return;
    }

    limparResultados();
    result.textContent = "Buscando...";

    try {
        // 1. Descobre a latitude e a longitude da cidade
        const urlCidade = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cidade)}&count=1&language=pt&countryCode=BR`;
        const local = await buscarJSON(urlCidade);

        if (!local.results || local.results.length === 0) {
            result.textContent = "Cidade não encontrada.";
            return;
        }

        const { latitude, longitude, name, admin1 } = local.results[0];

        // 2. Busca o clima de cada hora do dia escolhido
        const urlClima = `https://archive-api.open-meteo.com/v1/archive?latitude=${latitude}&longitude=${longitude}&start_date=${dataEscolhida}&end_date=${dataEscolhida}&hourly=temperature_2m,relative_humidity_2m,wind_speed_10m,cloud_cover&wind_speed_unit=ms&timezone=auto`;
        const dados = await buscarJSON(urlClima);

        const temperatura = media(dados.hourly.temperature_2m);

        if (temperatura === null) {
            result.textContent = "Ainda não há dados para essa data. Tente uma data mais antiga.";
            return;
        }

        mostrar("temperatura", temperatura, "°C");
        mostrar("umidade", media(dados.hourly.relative_humidity_2m), "%");
        mostrar("vento", media(dados.hourly.wind_speed_10m), "m/s");
        mostrar("nebulosidade", media(dados.hourly.cloud_cover), "%");

        result.textContent = `Médias do dia em ${name}, ${admin1}. Dados: Open-Meteo.com`;

    } catch (erro) {
        console.error("Erro:", erro);
        result.textContent = "";
        alert("Não foi possível consultar o clima: " + erro.message);
    }
});

btnL.addEventListener("click", (event) => {
    event.preventDefault();
    form.reset();
    limparResultados();
});