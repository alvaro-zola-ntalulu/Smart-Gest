// Banco de dados de utilizadores permitidos
const usuariosPermitidos = {
    "alvaro": { senha: "admin2026", nome: "Álvaro Zola Ntalulu", inicial: "AN" },
    "francisco": { senha: "vendas123", nome: "Francisco Gamboa", inicial: "FG" }
};
const senhasPadraoUsuarios = Object.fromEntries(
    Object.entries(usuariosPermitidos).map(([usuario, conta]) => [usuario, conta.senha])
);

// Busca o utilizador logado ou define um padrão ("comum") se não encontrar
function getUsuarioAtivo() {
    return localStorage.getItem("usuario_logado") || "comum";
}

// Inicialização das variáveis globais
let produtos = [];
let clientes = [];
let vendas = [];

// VARIÁVEL AUXILIAR PARA GUARDAR O ÍNDICE DO PRODUTO A SER ELIMINADO
let produtoIndexParaEliminar = null;

// Carrega os dados isolados do utilizador ativo
function carregarDadosDoUsuario() {
    const usuario = getUsuarioAtivo();

    produtos = JSON.parse(localStorage.getItem(`vendas_produtos_${usuario}`)) || [
        { nome: "Arroz 5kg", preco: 2500, custo: 1900, stock: 15 },
        { nome: "Óleo 1L", preco: 1800, custo: 1300, stock: 8 },
        { nome: "Feijão 1kg", preco: 1200, custo: 850, stock: 25 },
        { nome: "Sabão 200g", preco: 500, custo: 320, stock: 2 }
    ];

    clientes = JSON.parse(localStorage.getItem(`vendas_clientes_${usuario}`)) || [
        { nome: "Álvaro Zola Ntalulu", telefone: "923 456 789" },
        { nome: "Francisco Gamboa", telefone: "924 111 222" }
    ];

    vendas = JSON.parse(localStorage.getItem(`vendas_historico_${usuario}`)) || [];
}

// Executado sempre que qualquer página é totalmente carregada
window.addEventListener("load", function() {
    // 1. Garante o carregamento dos dados certos antes de tudo
    carregarDadosDoUsuario();
    aplicarConfiguracoesSalvas();

    const path = window.location.pathname;
    const paginaAtual = path.substring(path.lastIndexOf('/') + 1);

    // 2. Bloqueia a execução do renderHeaderUsuario se estiver no index ou no login
    if (paginaAtual !== "index.html" && paginaAtual !== "" && paginaAtual !== "login.html" && paginaAtual !== "registro.html") {
        renderHeaderUsuario();
        updateIbanDisplays(); // CORREÇÃO: Executa aqui de forma segura após carregar o usuário
    }

    if (paginaAtual === "dashboard.html") {
        renderDashboardEInsights();
    } 
    else if (paginaAtual === "produtos.html") {
        renderProdutos();
        
        const searchInput = document.getElementById('search-input');
        if (searchInput) {
            searchInput.addEventListener('input', renderProdutos);
        }

        ['prod-custo', 'prod-preco'].forEach(id => {
            const input = document.getElementById(id);
            if (input) input.addEventListener('input', updateProductProfit);
        });
    } 
    else if (paginaAtual === "vendas.html") {
        renderVendasFormOptions();
        updateSaleTotal();
    } 
    else if (paginaAtual === "clientes.html") {
        renderClientes();
    } 
    else if (paginaAtual === "relatorios.html") {
        const filterInput = document.getElementById('report-month-filter');
        if (filterInput) {
            filterInput.value = new Date().getMonth();
        }
        renderRelatorios();
    }
});

function renderHeaderUsuario() {
    const usuarioLogado = JSON.parse(sessionStorage.getItem('usuario_sessao'));
    
    if (!usuarioLogado) {
        const path = window.location.pathname.replace(/\\/g, '/');
        window.location.href = path.includes('/pages/rede_cooperativa/')
            ? '../login.html'
            : 'login.html';
        return;
    }

    const perfil = JSON.parse(localStorage.getItem(`smartgest_perfil_${getUsuarioAtivo()}`) || '{}');
    const nome = perfil.nome || usuarioLogado.nome;
    const cargo = perfil.cargo || "Administrador da Conta";
    const elemDropdownName = document.getElementById('dropdown-user-name');
    const elemWelcomeName = document.getElementById('welcome-name');
    const elemAvatar = document.getElementById('user-avatar');
    const elemCargo = document.querySelector('.dropdown-user-role');

    if (elemDropdownName) elemDropdownName.innerText = nome;
    if (elemWelcomeName) elemWelcomeName.innerText = nome;
    if (elemAvatar) elemAvatar.innerText = obterIniciaisUsuario(nome) || usuarioLogado.inicial;
    if (elemCargo) elemCargo.innerText = cargo;
}

function obterIniciaisUsuario(nome) {
    const partes = String(nome || "").trim().split(/\s+/).filter(Boolean);
    if (partes.length === 0) return "";
    return partes.length > 1
        ? `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase()
        : partes[0][0].toUpperCase();
}

// Fechar Dropdown ao clicar fora
window.addEventListener('click', function(e) {
    const dropdown = document.getElementById('profile-dropdown-menu');
    const profileBtn = document.querySelector('.user-profile');
    if (dropdown && !dropdown.contains(e.target) && profileBtn && !profileBtn.contains(e.target)) {
        dropdown.classList.remove('show');
    }
});

function toggleProfileDropdown(event) {
    event.stopPropagation();
    const dropdown = document.getElementById('profile-dropdown-menu');
    if (dropdown) dropdown.classList.toggle('show');
}

// Persiste os dados na chave única do utilizador logado
function persistData() {
    const usuario = getUsuarioAtivo();
    localStorage.setItem(`vendas_produtos_${usuario}`, JSON.stringify(produtos));
    localStorage.setItem(`vendas_clientes_${usuario}`, JSON.stringify(clientes));
    localStorage.setItem(`vendas_historico_${usuario}`, JSON.stringify(vendas));
}

// LÓGICA DE AUTENTICAÇÃO
function handleLogin(event) {
    event.preventDefault();
    const userIn = document.getElementById('username').value.trim().toLowerCase();
    const passIn = document.getElementById('password').value;
    const errorDiv = document.getElementById('error-message');
    const senhaGuardada = localStorage.getItem(`smartgest_seguranca_${userIn}`);

    if (usuariosPermitidos[userIn] && senhaGuardada) {
        usuariosPermitidos[userIn].senha = senhaGuardada;
    }

    if (usuariosPermitidos[userIn] && usuariosPermitidos[userIn].senha === passIn) {
        if (errorDiv) errorDiv.classList.add('hidden');
        
        sessionStorage.setItem('usuario_sessao', JSON.stringify(usuariosPermitidos[userIn]));
        localStorage.setItem('usuario_logado', userIn);
        registrarAtividade(userIn, { ultimoAcesso: new Date().toISOString() });
        
        window.location.href = 'dashboard.html';
    } else {
        if (errorDiv) errorDiv.classList.remove('hidden');
        document.getElementById('password').value = "";
    }
}

function handleLogout() {
    sessionStorage.removeItem('usuario_sessao');
    localStorage.removeItem('usuario_logado');
    const path = window.location.pathname.replace(/\\/g, '/');
    window.location.href = path.includes('/pages/rede_cooperativa/')
        ? '../../index.html'
        : '../index.html';
}

// ==========================================
// GESTÃO DE PRODUTOS (CORRIGIDO)
// ==========================================
function renderProdutos() {
    const tbody = document.getElementById('products-table-body');
    if (!tbody) return;

    produtos.sort((a, b) => a.nome.localeCompare(b.nome, 'pt', { sensitivity: 'base' }));

    const searchInput = document.getElementById('search-input');
    const termoPesquisa = searchInput ? searchInput.value.toLowerCase().trim() : "";

    tbody.innerHTML = "";
    let contadorExibidos = 0;

    produtos.forEach((prod, index) => {
        if (termoPesquisa !== "" && !prod.nome.toLowerCase().includes(termoPesquisa)) {
            return; 
        }

        contadorExibidos++;
        const custoBase = prod.custo !== undefined ? prod.custo : Math.round(prod.preco * 0.75);
        const lucro = prod.preco - custoBase;
        tbody.innerHTML += `
            <tr>
                <td>${prod.nome}</td>
                <td>${custoBase.toLocaleString('pt-PT')} Kz</td>
                <td>${prod.preco.toLocaleString('pt-PT')} Kz</td>
                <td>${lucro.toLocaleString('pt-PT')} Kz</td>
                <td>${prod.stock}</td>
                <td>
                    <button class="btn-edit" onclick="editProduct(${index})"><i class="fa-solid fa-pencil"></i></button>
                    <button class="btn-delete" onclick="openDeleteProductModal(${index})"><i class="fa-solid fa-trash"></i></button>
                </td>
            </tr>
        `;
    });
    
    const footerText = document.getElementById('products-total-footer');
    if (footerText) {
        footerText.innerText = termoPesquisa === "" 
            ? `Total de produtos: ${produtos.length}` 
            : `Produtos encontrados: ${contadorExibidos}`;
    }
}

function openProductModal() {
    document.getElementById('product-form-container').classList.remove('hidden-element');
    document.getElementById('product-form-title').innerText = "Adicionar Novo Produto";
    document.getElementById('product-edit-index').value = "";
    clearProductForm();
}

function closeProductModal() { 
    document.getElementById('product-form-container').classList.add('hidden-element'); 
}

function clearProductForm() {
    document.getElementById('prod-nome').value = "";
    document.getElementById('prod-preco').value = "";
    document.getElementById('prod-custo').value = "";
    document.getElementById('prod-lucro').value = "";
    document.getElementById('prod-stock').value = "";
}

function updateProductProfit() {
    const preco = parseFloat(document.getElementById('prod-preco').value);
    const custo = parseFloat(document.getElementById('prod-custo').value);
    const lucroInput = document.getElementById('prod-lucro');

    lucroInput.value = Number.isFinite(preco) && Number.isFinite(custo) ? preco - custo : "";
}

function saveProduct() {
    const nome = document.getElementById('prod-nome').value.trim();
    const preco = parseFloat(document.getElementById('prod-preco').value);
    const custo = parseFloat(document.getElementById('prod-custo').value);
    const stock = parseInt(document.getElementById('prod-stock').value);
    const index = document.getElementById('product-edit-index').value;

    if(!nome || isNaN(preco) || isNaN(custo) || isNaN(stock)) {
        showProductAlert("Campos Incompletos", "Por favor, preencha todos os campos do produto corretamente!", "error");
        return;
    }

    const item = { nome, preco, custo, lucro: preco - custo, stock };
    if(index === "") { 
        produtos.push(item); 
        showProductAlert("Produto Adicionado", `"${nome}" foi registado no sistema com sucesso.`, "success");
    } else { 
        produtos[index] = item; 
        showProductAlert("Produto Atualizado", `As alterações em "${nome}" foram guardadas.`, "success");
    }
    
    persistData();
    renderProdutos();
    closeProductModal();
}

function editProduct(index) {
    const prod = produtos[index];
    document.getElementById('product-form-title').innerText = "Editar Produto";
    document.getElementById('product-edit-index').value = index;
    document.getElementById('prod-nome').value = prod.nome;
    document.getElementById('prod-preco').value = prod.preco;
    const custoEdicao = prod.custo !== undefined ? prod.custo : Math.round(prod.preco * 0.75);
    document.getElementById('prod-custo').value = custoEdicao;
    updateProductProfit();
    document.getElementById('prod-stock').value = prod.stock;
    document.getElementById('product-form-container').classList.remove('hidden-element');
}

// MUDANÇA DE NOME PARA EVITAR CONFLITOS E REGRAS DO MODAL
function openDeleteProductModal(index) {
    produtoIndexParaEliminar = index;
    const prod = produtos[index];
    
    // Insere o nome do produto no modal HTML
    const labelNome = document.getElementById('delete-product-name');
    if(labelNome) labelNome.innerText = prod.nome;
    
    // Vincula a execução ao botão do modal
    const btnConfirm = document.getElementById('confirm-delete-product-btn');
    if(btnConfirm) btnConfirm.onclick = executeProductDeletion;
    
    // Mostra o modal na tela
    const modal = document.getElementById('delete-product-modal');
    if(modal) modal.style.display = 'flex';
}

function executeProductDeletion() {
    if (produtoIndexParaEliminar !== null) {
        produtos.splice(produtoIndexParaEliminar, 1);
        persistData();
        renderProdutos();
        closeDeleteProductModal();
        showProductAlert("Sucesso", "O produto foi eliminado do inventário com sucesso!", "success");
    }
}

function closeDeleteProductModal() {
    const modal = document.getElementById('delete-product-modal');
    if(modal) modal.style.display = 'none';
    produtoIndexParaEliminar = null;
}

function showProductAlert(title, message, type) {
    const iconDiv = document.getElementById('product-alert-icon');
    const btn = document.getElementById('product-alert-btn');
    const modal = document.getElementById('product-alert-modal');
    
    if(!modal || !iconDiv || !btn) return;

    document.getElementById('product-alert-title').innerText = title;
    document.getElementById('product-alert-message').innerText = message;
    
    if (type === "success") {
        iconDiv.innerHTML = '<i class="fa-solid fa-circle-check"></i>';
        iconDiv.style.color = "#10b981"; 
        btn.style.background = "#2563eb"; 
    } else {
        iconDiv.innerHTML = '<i class="fa-solid fa-circle-xmark"></i>';
        iconDiv.style.color = "#ef4444"; 
        btn.style.background = "#ef4444";
    }
    
    modal.style.display = 'flex';
}

function closeProductAlertModal() {
    const modal = document.getElementById('product-alert-modal');
    if(modal) modal.style.display = 'none';
}

// ==========================================
// GESTÃO DE CLIENTES
// ==========================================

// Variável global temporária para controlar qual cliente apagar através do modal
let clientIndexToDelete = null;

function renderClientes() {
    const tbody = document.getElementById('clients-table-body');
    if (!tbody) return;

    tbody.innerHTML = "";
    clientes.forEach((cli, index) => {
        tbody.innerHTML += `
            <tr>
                <td>${cli.nome}</td>
                <td>${cli.telefone}</td>
                <td style="text-align: center;">
                    <button class="btn-edit" onclick="editClient(${index})"><i class="fa-solid fa-pencil"></i></button>
                    <button class="btn-delete" onclick="openDeleteClientModal(${index})"><i class="fa-solid fa-trash"></i></button>
                </td>
            </tr>
        `;
    });
    
    const footerText = document.getElementById('clients-total-footer');
    if (footerText) footerText.innerText = `Total de clientes: ${clientes.length}`;
}

function openClientModal() {
    document.getElementById('client-form-container').classList.remove('hidden-element');
    document.getElementById('client-form-title').innerText = "Adicionar Novo Cliente";
    document.getElementById('client-edit-index').value = "";
    document.getElementById('cli-nome').value = "";
    document.getElementById('cli-telefone').value = "";
}

function closeClientModal() {
    document.getElementById('client-form-container').classList.add('hidden-element');
}

// ALERTA PERSONALIZADO PARA CLIENTES
function showClientAlert(title, message, isSuccess = false) {
    const modal = document.getElementById('client-alert-modal');
    const iconDiv = document.getElementById('client-alert-icon');
    const titleH3 = document.getElementById('client-alert-title');
    const messageP = document.getElementById('client-alert-message');
    const btn = document.getElementById('client-alert-btn');

    if (!modal) return;

    titleH3.innerText = title;
    messageP.innerText = message;

    if (isSuccess) {
        iconDiv.innerHTML = '<i class="fa-solid fa-circle-check"></i>';
        iconDiv.style.color = "#22c55e"; // Verde
        btn.style.background = "#22c55e";
    } else {
        iconDiv.innerHTML = '<i class="fa-solid fa-circle-xmark"></i>';
        iconDiv.style.color = "#ef4444"; // Vermelho
        btn.style.background = "#2563eb"; // Azul padrão
    }

    modal.style.display = "flex";
}

function closeClientAlertModal() {
    const modal = document.getElementById('client-alert-modal');
    if (modal) modal.style.display = "none";
}

function saveClient() {
    const nome = document.getElementById('cli-nome').value.trim();
    const telefone = document.getElementById('cli-telefone').value.trim();
    const index = document.getElementById('client-edit-index').value;

    if (!nome || !telefone) {
        showClientAlert("Campos Vazios", "Por favor, preencha todos os campos do cliente antes de guardar.", false);
        return;
    }

    if (telefone.length !== 9) {
        showClientAlert("Telefone Inválido", "Erro: O número de telefone tem de ter obrigatoriamente 9 dígitos!", false);
        document.getElementById('cli-telefone').focus();
        return;
    }

    const item = { nome, telefone };
    if(index === "") {
        clientes.push(item);
        showClientAlert("Sucesso!", `O cliente "${nome}" foi registado com sucesso.`, true);
    } else {
        clientes[index] = item;
        showClientAlert("Atualizado!", `Os dados do cliente "${nome}" foram atualizados.`, true);
    }

    persistData();
    renderClientes();
    closeClientModal();
}

function editClient(index) {
    const cli = clientes[index];
    document.getElementById('client-form-title').innerText = "Editar Cliente";
    document.getElementById('client-edit-index').value = index;
    document.getElementById('cli-nome').value = cli.nome;
    document.getElementById('cli-telefone').value = cli.telefone;
    document.getElementById('client-form-container').classList.remove('hidden-element');
}

// CONTROLADORES DO MODAL DE ELIMINAÇÃO
function openDeleteClientModal(index) {
    clientIndexToDelete = index;
    const modal = document.getElementById('delete-client-modal');
    const nameSpan = document.getElementById('delete-client-name');
    const confirmBtn = document.getElementById('confirm-delete-client-btn');

    if (modal && nameSpan) {
        nameSpan.innerText = clientes[index].nome;
        modal.style.display = "flex";
        
        // Atribui o clique de confirmação diretamente ao botão do modal
        confirmBtn.onclick = function() {
            executeClientDelete();
        };
    }
}

function closeDeleteClientModal() {
    const modal = document.getElementById('delete-client-modal');
    if (modal) modal.style.display = "none";
    clientIndexToDelete = null;
}

function executeClientDelete() {
    if (clientIndexToDelete !== null) {
        const nomeRemovido = clientes[clientIndexToDelete].nome;
        clientes.splice(clientIndexToDelete, 1);
        
        persistData();
        renderClientes();
        closeDeleteClientModal();
        
        // Feedback visual rápido de que apagou
        showClientAlert("Eliminado", `O cliente "${nomeRemovido}" foi removido do sistema.`, true);
    }
}
// ==========================================
// SISTEMA DE EFETUAR VENDAS & CARRINHO
// ==========================================

let carrinhoVenda = [];
let vendaSucessoLink = false;

function renderVendasFormOptions() {
    const clientSelect = document.getElementById('sale-client-select');
    const prodSelect = document.getElementById('sale-product-select');

    if (!clientSelect || !prodSelect) return;

    clientSelect.innerHTML = '<option value="">Selecionar cliente</option>';
    clientes.forEach((c, idx) => {
        clientSelect.innerHTML += `<option value="${idx}">${c.nome}</option>`;
    });

    prodSelect.innerHTML = '<option value="">Selecionar produto</option>';
    produtos.forEach((p, idx) => {
        prodSelect.innerHTML += `<option value="${idx}">${p.nome} (Dispo: ${p.stock})</option>`;
    });

    toggleClientSelect();
    updateItemPreviewTotal();
    renderSaleCart();
}

function toggleClientSelect() {
    const selecionado = document.querySelector('input[name="sale-buyer-type"]:checked');
    const wrapper = document.getElementById('sale-client-wrapper');
    const selectCliente = document.getElementById('sale-client-select');

    if (!wrapper) return;

    if (selecionado && selecionado.value === "cliente") {
        wrapper.style.display = "block";
    } else {
        wrapper.style.display = "none";
        if (selectCliente) selectCliente.value = "";
    }
}

function obterCompradorSelecionado() {
    const selecionado = document.querySelector('input[name="sale-buyer-type"]:checked');

    if (!selecionado) {
        return {
            valido: false,
            erroTitulo: "Comprador Não Selecionado",
            erroMsg: "Escolha se a venda é para um Cliente Registado ou para Consumidor Avulso."
        };
    }

    if (selecionado.value === "consumidor_avulso") {
        return {
            valido: true,
            tipo: "consumidor_avulso",
            nome: "Consumidor Avulso",
            telefone: null
        };
    }

    const selectCliente = document.getElementById('sale-client-select');
    const clientIdx = selectCliente ? selectCliente.value : "";

    if (clientIdx === "" || !clientes[clientIdx]) {
        return {
            valido: false,
            erroTitulo: "Cliente Obrigatório",
            erroMsg: "Marcou Cliente Registado. Selecione um cliente na lista ou mude para Consumidor Avulso."
        };
    }

    const cli = clientes[clientIdx];
    return {
        valido: true,
        tipo: "cliente",
        nome: cli.nome,
        telefone: cli.telefone || null
    };
}

function onSaleProductChange() {
    const prodSelect = document.getElementById('sale-product-select');
    const unitPriceInput = document.getElementById('sale-unit-price');
    const prodIdx = prodSelect ? prodSelect.value : "";

    if (prodIdx !== "" && produtos[prodIdx]) {
        unitPriceInput.value = produtos[prodIdx].preco.toLocaleString('pt-PT') + " Kz";
    } else {
        unitPriceInput.value = "0 Kz";
    }

    updateItemPreviewTotal();
}

function updateItemPreviewTotal() {
    const prodSelect = document.getElementById('sale-product-select');
    const qtyInput = document.getElementById('sale-qty');
    const subtotalDiv = document.getElementById('sale-item-subtotal');

    if (!prodSelect || !qtyInput || !subtotalDiv) return;

    const prodIdx = prodSelect.value;
    const qty = parseInt(qtyInput.value) || 0;

    if (prodIdx !== "" && produtos[prodIdx] && qty > 0) {
        const subtotal = produtos[prodIdx].preco * qty;
        subtotalDiv.innerText = subtotal.toLocaleString('pt-PT') + " Kz";
    } else {
        subtotalDiv.innerText = "0 Kz";
    }
}

// Mantida por compatibilidade com chamadas antigas
function updateSaleTotal() {
    onSaleProductChange();
}

function addProductToSale(event) {
    if (event) event.preventDefault();

    const comprador = obterCompradorSelecionado();
    if (!comprador.valido) {
        showSaleAlert(comprador.erroTitulo, comprador.erroMsg, false);
        return;
    }

    const prodIdx = document.getElementById('sale-product-select').value;
    const qty = parseInt(document.getElementById('sale-qty').value) || 0;

    if (prodIdx === "" || !produtos[prodIdx]) {
        showSaleAlert("Produto Inválido", "Selecione um produto antes de adicionar à venda.", false);
        return;
    }

    if (qty <= 0) {
        showSaleAlert("Quantidade Inválida", "Informe uma quantidade maior que zero.", false);
        return;
    }

    const produto = produtos[prodIdx];
    const indexExistente = carrinhoVenda.findIndex(item => item.prodIdx === parseInt(prodIdx));
    const qtdJaNoCarrinho = indexExistente !== -1 ? carrinhoVenda[indexExistente].quantidade : 0;

    if (qtdJaNoCarrinho + qty > produto.stock) {
        showSaleAlert(
            "Stock Insuficiente",
            `Apenas tens ${produto.stock} unidade(s) de "${produto.nome}" em estoque (já tens ${qtdJaNoCarrinho} nesta venda).`,
            false
        );
        return;
    }

    const custoUnit = produto.custo !== undefined ? produto.custo : Math.round(produto.preco * 0.75);

    if (indexExistente !== -1) {
        carrinhoVenda[indexExistente].quantidade += qty;
        carrinhoVenda[indexExistente].subtotal =
            carrinhoVenda[indexExistente].quantidade * carrinhoVenda[indexExistente].precoUnit;
    } else {
        carrinhoVenda.push({
            prodIdx: parseInt(prodIdx),
            nome: produto.nome,
            quantidade: qty,
            precoUnit: produto.preco,
            custoUnit: custoUnit,
            subtotal: produto.preco * qty
        });
    }

    document.getElementById('sale-product-select').value = "";
    document.getElementById('sale-qty').value = "1";
    document.getElementById('sale-unit-price').value = "0 Kz";
    document.getElementById('sale-item-subtotal').innerText = "0 Kz";

    renderSaleCart();
}

function removeSaleItem(index) {
    carrinhoVenda.splice(index, 1);
    renderSaleCart();
}

function renderSaleCart() {
    const tbody = document.getElementById('sale-items-tbody');
    const totalVendaDiv = document.getElementById('sale-total');
    if (!tbody || !totalVendaDiv) return;

    tbody.innerHTML = "";
    let totalGeral = 0;

    if (carrinhoVenda.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="5" style="padding: 12px; text-align: center; color: #64748b;">
                    Nenhum produto adicionado ainda.
                </td>
            </tr>
        `;
        totalVendaDiv.innerText = "0 Kz";
        return;
    }

    carrinhoVenda.forEach((item, idx) => {
        totalGeral += item.subtotal;
        tbody.innerHTML += `
            <tr style="border-bottom: 1px solid #f1f5f9;">
                <td style="padding: 8px;">${item.nome}</td>
                <td style="padding: 8px;">${item.quantidade}</td>
                <td style="padding: 8px;">${item.precoUnit.toLocaleString('pt-PT')} Kz</td>
                <td style="padding: 8px;"><strong>${item.subtotal.toLocaleString('pt-PT')} Kz</strong></td>
                <td style="padding: 8px;">
                    <button type="button" class="btn-delete" onclick="removeSaleItem(${idx})" title="Remover item">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </td>
            </tr>
        `;
    });

    totalVendaDiv.innerText = totalGeral.toLocaleString('pt-PT') + " Kz";
}

function showSaleAlert(title, message, isSuccess = false) {
    const titleEl = document.getElementById('sale-alert-title');
    const msgEl = document.getElementById('sale-alert-message');
    const iconDiv = document.getElementById('sale-alert-icon');
    const btn = document.getElementById('sale-alert-btn');
    const modal = document.getElementById('sale-alert-modal');

    if (titleEl) titleEl.innerText = title;
    if (msgEl) msgEl.innerText = message;

    if (iconDiv) {
        iconDiv.innerHTML = isSuccess
            ? '<i class="fa-solid fa-circle-check"></i>'
            : '<i class="fa-solid fa-circle-xmark"></i>';
        iconDiv.style.color = isSuccess ? "#22c55e" : "#ef4444";
    }

    if (btn) {
        btn.style.background = isSuccess ? "#22c55e" : "#2563eb";
    }

    vendaSucessoLink = isSuccess;

    if (modal) modal.style.display = 'flex';
}

function closeSaleAlertModal() {
    const modal = document.getElementById('sale-alert-modal');
    if (modal) modal.style.display = 'none';

    if (vendaSucessoLink) {
        window.location.href = "dashboard.html";
    }
}

function registerSale(event) {
    if (event) event.preventDefault();

    const comprador = obterCompradorSelecionado();
    if (!comprador.valido) {
        showSaleAlert(comprador.erroTitulo, comprador.erroMsg, false);
        return;
    }

    if (carrinhoVenda.length === 0) {
        showSaleAlert(
            "Carrinho Vazio",
            "Adicione pelo menos um produto usando o botão 'ADICIONAR MAIS PRODUTOS' antes de finalizar.",
            false
        );
        return;
    }

    // Confere estoque de todos os itens antes de alterar qualquer dado
    for (const item of carrinhoVenda) {
        const prod = produtos[item.prodIdx];
        if (!prod || item.quantidade > prod.stock) {
            showSaleAlert(
                "Stock Insuficiente",
                `Estoque insuficiente para "${item.nome}". Disponível: ${prod ? prod.stock : 0}.`,
                false
            );
            return;
        }
    }

    const agora = new Date();
    const dataFormatada =
        agora.toLocaleDateString('pt-PT') +
        " " +
        agora.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });
    const timestamp = agora.getTime();

    // Deduz estoque e regista cada item compatível com Dashboard e Relatórios
    carrinhoVenda.forEach(item => {
        const prod = produtos[item.prodIdx];
        prod.stock -= item.quantidade;

        const lucroItem = (item.precoUnit - item.custoUnit) * item.quantidade;

        vendas.unshift({
            data: dataFormatada,
            timestamp: timestamp,
            tipoComprador: comprador.tipo,
            cliente: comprador.nome,
            telefoneCliente: comprador.telefone,
            produto: item.nome,
            quantidade: item.quantidade,
            total: item.subtotal,
            lucro: lucroItem,
            lucru: lucroItem
        });
    });

    persistData();

    carrinhoVenda = [];
    document.querySelectorAll('input[name="sale-buyer-type"]').forEach(r => (r.checked = false));
    document.getElementById('sale-product-select').value = "";
    document.getElementById('sale-qty').value = "1";
    document.getElementById('sale-unit-price').value = "0 Kz";
    document.getElementById('sale-item-subtotal').innerText = "0 Kz";

    renderVendasFormOptions();
    showSaleAlert(
        "Venda Concluída!",
        `Sucesso! A venda para "${comprador.nome}" foi registada e o estoque atualizado.`,
        true
    );
}

// DASHBOARD E GRÁFICO SVG
function renderDashboardEInsights() {
    const pQtd = document.getElementById('dash-produtos-qtd');
    const cQtd = document.getElementById('dash-clientes-qtd');
    if (!pQtd || !cQtd) return;

    pQtd.innerText = produtos.length;
    cQtd.innerText = clientes.length;

    const hojeStr = new Date().toLocaleDateString('pt-PT');
    let totalDinheiroHoje = 0;
    let totalVendasHoje = 0;

    vendas.forEach(v => {
        if(v.data && v.data.startsWith(hojeStr)) {
            totalDinheiroHoje += v.total;
            totalVendasHoje++;
        }
    });

    document.getElementById('dash-vendas-qtd').innerText = totalVendasHoje;
    document.getElementById('dash-receita-total').innerText = totalDinheiroHoje.toLocaleString('pt-PT') + " Kz";

    const lowStockList = document.getElementById('dash-low-stock-list');
    if (lowStockList) {
        lowStockList.innerHTML = "";
        let contagemBaixoStock = 0;
        const limiteBaixoStock = getConfigUsuario().limiteBaixoStock;
        const iconColors = ["bg-danger-icon", "bg-warning-icon", "bg-info-icon"];

        produtos.forEach(p => {
            if(p.stock <= limiteBaixoStock) {
                let classeCor = iconColors[contagemBaixoStock % iconColors.length];
                contagemBaixoStock++;
                
                lowStockList.innerHTML += `
                    <li>
                        <div class="stock-item-left">
                            <div class="stock-icon-wrapper ${classeCor}">
                                <i class="fa-solid fa-box-open" style="font-size:0.85rem;"></i>
                            </div>
                            <span style="font-weight: 600; color:#334155;">${p.nome}</span>
                        </div>
                        <strong style="color: #ef4444; font-size:0.9rem;">${p.stock} ${p.stock === 1 ? 'unidade' : 'unidades'}</strong>
                    </li>
                `;
            }
        });

        if(contagemBaixoStock === 0) {
            lowStockList.innerHTML = "<li><span class='text-green' style='font-size:0.9rem;'><i class='fa-solid fa-circle-check'></i> Todo o inventário está seguro!</span></li>";
        }
    }

    const dataAtual = new Date();
    const diaSemanaAtual = dataAtual.getDay(); 
    
    const distanciaParaSegunda = diaSemanaAtual === 0 ? -6 : 1 - diaSemanaAtual;
    const segundaFeiraCorrente = new Date(dataAtual);
    segundaFeiraCorrente.setDate(dataAtual.getDate() + distanciaParaSegunda);

    let faturamentoDiasSemanas = [0, 0, 0, 0, 0, 0, 0]; 
    let stringsDasDatasSemanas = [];

    for (let i = 0; i < 7; i++) {
        const diaLoop = new Date(segundaFeiraCorrente);
        diaLoop.setDate(segundaFeiraCorrente.getDate() + i);
        stringsDasDatasSemanas.push(diaLoop.toLocaleDateString('pt-PT'));
    }

    vendas.forEach(v => {
        if (v.data) {
            const dataVendaApenas = v.data.split(' ')[0];
            const indexDia = stringsDasDatasSemanas.indexOf(dataVendaApenas);
            if (indexDia !== -1) {
                faturamentoDiasSemanas[indexDia] += v.total;
            }
        }
    });

    const faturamentoMaximo = Math.max(...faturamentoDiasSemanas, 10000); 
    const labelMax = document.getElementById('chart-max-value');
    if (labelMax) labelMax.innerText = `Pico da semana: ${faturamentoMaximo.toLocaleString('pt-PT')} Kz`;

    const coordenadasX = [35, 105, 175, 245, 315, 385, 455];
    const alturaBaseSVG = 150; 
    const topoMaxSVG = 30;     

    let stringPontosPolyline = "";
    const dotsGroup = document.getElementById('chart-dots-group');
    if (dotsGroup) dotsGroup.innerHTML = "";

    faturamentoDiasSemanas.forEach((valor, idx) => {
        const x = coordenadasX[idx];
        const proporcao = valor / faturamentoMaximo;
        const y = alturaBaseSVG - (proporcao * (alturaBaseSVG - topoMaxSVG));

        stringPontosPolyline += `${x},${y} `;

        if (dotsGroup) {
            dotsGroup.innerHTML += `
                <circle cx="${x}" cy="${y}" r="5" fill="#2563eb" stroke="#ffffff" stroke-width="2" />
                <text x="${x}" y="${y - 10}" font-size="9" font-weight="bold" fill="#1e293b" text-anchor="middle">
                    ${valor > 0 ? (valor / 1000) + 'k' : ''}
                </text>
            `;
        }
    });

    const polylineElem = document.getElementById('chart-polyline');
    if (polylineElem) {
        polylineElem.setAttribute('points', stringPontosPolyline.trim());
    }
}

// ==========================================
// RELATÓRIOS E FATURAÇÃO
// ==========================================
function renderRelatorios() {
    const filterInput = document.getElementById('report-month-filter');
    const tbody = document.getElementById('sales-report-table-body');
    if (!tbody || !filterInput) return;

    const mostrarLucro = getConfigUsuario().mostrarLucroRelatorios !== false;
    const lucroCard = document.getElementById('rep-lucro-count')?.closest('.badge');
    const lucroHeader = tbody.closest('table')?.querySelector('thead th:last-child');
    if (lucroCard) lucroCard.hidden = !mostrarLucro;
    if (lucroHeader) lucroHeader.hidden = !mostrarLucro;

    const filtroSelecionado = filterInput.value;
    tbody.innerHTML = "";

    let faturadoTotal = 0;
    let lucroTotal = 0;
    let totalTransacoesCount = 0;
    let vendasSemLucroRegistado = 0;

    const mesesNomes = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
    
    if(filtroSelecionado === "ALL") {
        document.getElementById('report-scope-title').innerText = "Histórico Total Acumulado";
    } else {
        document.getElementById('report-scope-title').innerText = `Análise Mensal do Mês de ${mesesNomes[parseInt(filtroSelecionado)]}`;
    }

    vendas.forEach(v => {
        let incluirVenda = false;
        
        if(filtroSelecionado === "ALL") {
            incluirVenda = true;
        } else {
            let mesVenda = -1;
            if (v.timestamp) {
                mesVenda = new Date(v.timestamp).getMonth();
            } else if (v.data) {
                try {
                    const partesData = v.data.split(' ')[0];
                    const caractereDivisao = partesData.includes('/') ? '/' : '-';
                    mesVenda = parseInt(partesData.split(caractereDivisao)[1]) - 1;
                } catch(e) { mesVenda = -1; }
            }
            
            if(mesVenda === parseInt(filtroSelecionado)) {
                incluirVenda = true;
            }
        }

        if(incluirVenda) {
            faturadoTotal += v.total;
            const lucroRegistado = v.lucro !== undefined && v.lucro !== null ? v.lucro : v.lucru;
            const lucroItem = Number(lucroRegistado);
            const temLucroRegistado = lucroRegistado !== undefined
                && lucroRegistado !== null
                && String(lucroRegistado).trim() !== ""
                && Number.isFinite(lucroItem);
            if (temLucroRegistado) {
                lucroTotal += lucroItem;
            } else {
                vendasSemLucroRegistado++;
            }
            totalTransacoesCount++;

            tbody.innerHTML += `
                <tr>
                    <td>${v.data}</td>
                    <td>${v.cliente}</td>
                    <td>${v.produto}</td>
                    <td>${v.quantidade}</td>
                    <td><strong>${v.total.toLocaleString('pt-PT')} Kz</strong></td>
                    ${mostrarLucro ? `<td class="text-green report-profit-column"><strong>${temLucroRegistado ? `${lucroItem.toLocaleString('pt-PT')} Kz` : "—"}</strong></td>` : ""}
                </tr>
            `;
        }
    });

    document.getElementById('rep-vendas-count').innerText = totalTransacoesCount;
    document.getElementById('rep-receita-count').innerText = faturadoTotal.toLocaleString('pt-PT') + " Kz";
    document.getElementById('rep-lucro-count').innerText = lucroTotal.toLocaleString('pt-PT') + " Kz";
    const lucroNote = document.getElementById('rep-lucro-note');
    if (lucroNote) {
        lucroNote.style.display = vendasSemLucroRegistado === 0 ? "none" : "block";
        lucroNote.textContent = vendasSemLucroRegistado === 0
            ? ""
            : idiomaInterfaceAtual === "en"
                ? `Profit excluded for ${vendasSemLucroRegistado} sale${vendasSemLucroRegistado === 1 ? "" : "s"} without a recorded cost.`
                : `Lucro de ${vendasSemLucroRegistado} venda${vendasSemLucroRegistado === 1 ? "" : "s"} sem custo registado não incluído.`;
    }

    if (totalTransacoesCount === 0) {
        tbody.innerHTML = `<tr><td colspan="${mostrarLucro ? 6 : 5}" style="text-align:center; color:#94a3b8; padding: 20px;">Nenhum registo de venda encontrado para o período selecionado.</td></tr>`;
    }
}

// GERENCIAMENTO DE IBANS EXCLUSIVOS
function getIbans() {
    const usuario = getUsuarioAtivo();
    const chaveIbans = `ibans_${usuario}`;
    const ibans = localStorage.getItem(chaveIbans);
    const chaveIbansLegada = `smartgest_ibans_${usuario}`;
    const ibansLegados = localStorage.getItem(chaveIbansLegada);
    if (ibansLegados !== null) {
        const ibansAtuais = ibans === null ? [] : JSON.parse(ibans);
        const ibansConvertidos = JSON.parse(ibansLegados)
            .map(item => ({ banco: item.banco || "Conta", numero: item.numero || item.iban || "" }))
            .filter(item => item.numero);
        const normalizar = item => `${String(item.banco || "").trim().toLowerCase()}|${String(item.numero || "").replace(/\s+/g, "").toUpperCase()}`;
        const ibansMigrados = [...ibansAtuais];
        ibansConvertidos.forEach(item => {
            if (!ibansMigrados.some(atual => normalizar(atual) === normalizar(item))) {
                ibansMigrados.push(item);
            }
        });
        localStorage.setItem(chaveIbans, JSON.stringify(ibansMigrados));
        localStorage.removeItem(chaveIbansLegada);
        return ibansMigrados;
    }

    if (ibans !== null) return JSON.parse(ibans);

    return [
        { banco: "BAI", numero: "AO06 0040 0000 1234 5678 9012 3" }
    ];
}

function guardarIbans(ibans) {
    localStorage.setItem(`ibans_${getUsuarioAtivo()}`, JSON.stringify(ibans));
    updateIbanDisplays();
    if (typeof renderizarIbansPerfil === "function") renderizarIbansPerfil();
}

function updateIbanDisplays() {
    const ibans = getIbans();
    const dropdownList = document.getElementById("dropdown-iban-list");
    const modalList = document.getElementById("modal-iban-list");

    if (dropdownList) {
        if (ibans.length === 0) {
            dropdownList.innerHTML = `<p style="font-size: 0.8rem; color: #94a3b8; font-style: italic; margin-top: 5px;">Nenhum IBAN registado.</p>`;
        } else {
            dropdownList.innerHTML = ibans.map((item) => `
                <div class="iban-item" style="margin-bottom: 8px; font-size: 0.85rem;">
                    <span class="iban-label" style="font-weight: 700; display: block; color: #64748b;">${item.banco}:</span>
                    <span class="iban-value" style="word-break: break-all; color: #1e293b;">${item.numero}</span>
                </div>
            `).join('');
        }
    }

    if (modalList) {
        if (ibans.length === 0) {
            modalList.innerHTML = `<p style="font-size: 0.85rem; color: #94a3b8; text-align: center;">Nenhum IBAN adicionado.</p>`;
        } else {
            modalList.innerHTML = ibans.map((item, index) => `
                <div style="display: flex; justify-content: space-between; align-items: center; background: #f8fafc; padding: 8px; border-radius: 6px; border: 1px solid #e2e8f0; margin-bottom: 5px;">
                    <div style="font-size: 0.8rem; max-width: 80%;">
                        <strong style="color: #1e293b;">${item.banco}</strong><br>
                        <span style="color: #64748b; font-family: monospace;">${item.numero}</span>
                    </div>
                    <button onclick="removeIban(${index})" style="background: none; border: none; color: #ef4444; cursor: pointer; font-size: 1rem;" title="Remover">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </div>
            `).join('');
        }
    }
}

function openIbanManager(event) {
    if (event) event.stopPropagation();
    const modal = document.getElementById("iban-modal");
    if (modal) {
        modal.style.display = "flex";
        updateIbanDisplays();
    }
}

function closeIbanModal() {
    const modal = document.getElementById("iban-modal");
    if (modal) modal.style.display = "none";
}

function addIban() {
    const bancoInput = document.getElementById("iban-bank-input");
    const numeroInput = document.getElementById("iban-value-input");
    
    const banco = bancoInput.value.trim();
    const numero = numeroInput.value.trim();

    if (!banco || !numero) {
        mostrarToastConfig("Preencha o Nome do Banco e o IBAN.", "error");
        return;
    }

    const ibans = getIbans();
    ibans.push({ banco: banco, numero: numero });
    
    guardarIbans(ibans);
    
    bancoInput.value = "";
    numeroInput.value = "";
    mostrarToastConfig("IBAN adicionado com sucesso.");
}

function removeIban(index) {
    if (confirm("Tens a certeza que desejas remover este IBAN?")) {
        const ibans = getIbans();
        ibans.splice(index, 1);
        
        guardarIbans(ibans);
    }
}

function toggleMobileDrawer() {
    const drawer = document.getElementById('mobile-drawer');
    const overlay = document.getElementById('drawer-overlay');
    if (drawer && overlay) {
        drawer.classList.toggle('active');
        overlay.classList.toggle('active');
    }
}

// ==========================================
// DEFINIÇÕES DO SISTEMA (MODO, IDIOMA E TOAST)
// ==========================================

const traducoesSmartGest = {
    pt: {
        tituloConfig: "Definições do Sistema",
        subtituloConfig: "Configure o comportamento básico da sua plataforma de vendas.",
        labelModo: "Modo",
        labelIdioma: "Idioma",
        btnGuardarConfig: "Guardar Configurações",
        msgConfigSalva: "Definições guardadas com sucesso!",
        msgSegurancaSalva: "Senha atualizada com sucesso!"
    },
    en: {
        tituloConfig: "System Settings",
        subtituloConfig: "Configure the basic behavior of your sales platform.",
        labelModo: "Mode",
        labelIdioma: "Language",
        btnGuardarConfig: "Save Settings",
        msgConfigSalva: "Settings saved successfully!",
        msgSegurancaSalva: "Password updated successfully!"
    }
};

const traducoesTextoPtEn = {
    "Início": "Home",
    "Recursos": "Features",
    "Sistema": "System",
    "Desenvolvedores": "Developers",
    "Suporte": "Support",
    "Criar Conta": "Create Account",
    "Produtos": "Products",
    "Vendas": "Sales",
    "Clientes": "Customers",
    "Relatórios": "Reports",
    "Definições": "Settings",
    "Rede Cooperativa": "Cooperative Network",
    "Ajuda": "Help",
    "Perfil": "Profile",
    "Voltar": "Back",
    "Sair": "Log out",
    "Definições Gerais": "General Settings",
    "Sair do Sistema": "Log out",
    "Definições do Sistema": "System Settings",
    "Configure o comportamento básico da sua plataforma de vendas.": "Configure the basic behavior of your sales platform.",
    "Preferências Gerais": "General Preferences",
    "Segurança da Conta": "Account Security",
    "Atualize a sua palavra-passe e proteja o acesso à conta.": "Update your password and protect access to your account.",
    "Modo": "Mode",
    "Idioma": "Language",
    "Padrão": "Default",
    "Senha Atual": "Current Password",
    "Nova Senha": "New Password",
    "Confirmar Nova Senha": "Confirm New Password",
    "Introduza a senha atual": "Enter your current password",
    "Introduza a nova senha": "Enter a new password",
    "Repita a nova senha": "Confirm the new password",
    "Guardar Segurança": "Save Security",
    "Bloquear Sessão": "Lock Session",
    "Limite de alerta de baixo estoque (unidades)": "Low-stock alert threshold (units)",
    "Exibir lucro nos relatórios": "Show profit in reports",
    "Registo da última alteração/acesso": "Last change/access record",
    "Dados e Backup Local": "Local Data and Backup",
    "Exportar dados do utilizador (JSON)": "Export user data (JSON)",
    "Limpar dados locais do utilizador": "Clear user's local data",
    "SMARTGEST - Registar Venda": "SMARTGEST - Register Sale",
    "SMARTGEST - Login": "SMARTGEST - Login",
    "SmartGest - Gestão Inteligente": "SmartGest - Business Management",
    "SMARTGEST - Definições": "SMARTGEST - Settings",
    "SMARTGEST - Dashboard": "SMARTGEST - Dashboard",
    "SMARTGEST - Gestão de Clientes": "SMARTGEST - Customer Management",
    "SMARTGEST - Ajuda & Suporte": "SMARTGEST - Help & Support",
    "SMARTGEST - Relatórios": "SMARTGEST - Reports",
    "SMARTGEST - Gestão de Produtos": "SMARTGEST - Product Management",
    "SMARTGEST - Perfil": "SMARTGEST - Profile",
    "Gestão de Produtos": "Product Management",
    "Novo Produto": "New Product",
    "Nome do Produto": "Product Name",
    "Lucro (Kz)": "Profit (Kz)",
    "Calculado automaticamente": "Calculated automatically",
    "Preço de Custo (Kz)": "Cost Price (Kz)",
    "Preço de Venda (Kz)": "Sale Price (Kz)",
    "Quantidade Stock": "Stock Quantity",
    "Guardar Produto": "Save Product",
    "Pesquisar produto por nome...": "Search products by name...",
    "PRODUTO": "PRODUCT",
    "CUSTO BASE": "BASE COST",
    "PREÇO VENDA": "SALE PRICE",
    "LUCRO": "PROFIT",
    "STOCK": "STOCK",
    "AÇÕES": "ACTIONS",
    "Novo Cliente": "New Customer",
    "Nome Completo": "Full Name",
    "Telefone": "Phone",
    "Pesquisar cliente...": "Search customers...",
    "Guardar Cliente": "Save Customer",
    "Nome do Usuário": "Username",
    "Administrador da Conta": "Account Administrator",
    "Os Meus IBANs": "My IBANs",
    "Gerir Meus IBANs": "Manage My IBANs",
    "IBANs Registados:": "Registered IBANs:",
    "Nome do Banco": "Bank Name",
    "IBAN": "IBAN",
    "SUBTOTAL DO ITEM": "ITEM SUBTOTAL",
    "TOTAL DA VENDA": "SALE TOTAL",
    "Qtd": "Qty",
    "Preço Unit.": "Unit Price",
    "Subtotal": "Subtotal",
    "Ação": "Action",
    "Vender": "Sell",
    "Mais": "More",
    "Dica do dia": "Tip of the day",
    "Produtos com pouco stock": "Low-stock products",
    "Ver todos": "View all",
    "Todo o inventário está seguro!": "All inventory is healthy!",
    "Histórico Total Acumulado": "All-time History",
    "Registo Discriminado de Vendas": "Detailed Sales Record",
    "Histórico Geral de Transações": "General Transaction History",
    "Vendas Concluídas": "Completed Sales",
    "DATA/HORA": "DATE/TIME",
    "CLIENTE": "CUSTOMER",
    "QTD": "QTY",
    "TOTAL VENDA": "SALE TOTAL",
    "LUCRO ITEM": "ITEM PROFIT",
    "Nenhum registo de venda encontrado para o período selecionado.": "No sales found for the selected period.",
    "Guardar Configurações": "Save Settings",
    "Definições guardadas com sucesso!": "Settings saved successfully!",
    "Senha atualizada com sucesso!": "Password updated successfully!",
    "Dados locais exportados com sucesso.": "Local data exported successfully.",
    "Dados locais limpos. A página será atualizada.": "Local data cleared. The page will reload.",
    "Preencha o Nome do Banco e o IBAN.": "Enter the bank name and IBAN.",
    "IBAN adicionado com sucesso.": "IBAN added successfully.",
    "Português (Padrão)": "Portuguese (Default)",
    "Ex: Arroz 5kg": "E.g. 5kg rice",
    "Ex: Ana Paula": "E.g. Ana Paula",
    "Ex: 923456789": "E.g. 923456789",
    "Ex: 1800": "E.g. 1800",
    "Ex: 2500": "E.g. 2500",
    "Ex: 10": "E.g. 10",
    "Ex: BAI, BFA, BIC...": "E.g. BAI, BFA, BIC...",
    "AO06 0000...": "AO06 0000...",
    "Pesquisar por distribuidor, produto ou serviço...": "Search by distributor, product or service...",
    "Utilizador": "Username",
    "Palavra-passe": "Password",
    "ENTRAR": "LOG IN",
    "Registar Venda": "Register Sale",
    "Novo": "New",
    "Detalhes da Nova Venda": "New Sale Details",
    "Tipo de Comprador": "Buyer Type",
    "Cliente": "Customer",
    "Produto": "Product",
    "Quantidade": "Quantity",
    "Preço Unitário": "Unit Price",
    "Itens da Venda Atual": "Current Sale Items",
    "Cancelar": "Cancel",
    "Finalizar Venda": "Complete Sale",
    "Gestão de Clientes": "Customer Management",
    "Adicionar Novo Cliente": "Add New Customer",
    "Editar Cliente": "Edit Customer",
    "Eliminar Cliente?": "Delete Customer?",
    "Eliminar Produto?": "Delete Product?",
    "Dashboard": "Dashboard",
    "Registe sempre as suas vendas para saber exatamente quanto está a ganhar e controlar melhor o fluxo.": "Always record your sales to track earnings and cash flow.",
    "Vendas dos últimos 7 dias": "Sales in the last 7 days",
    "Pico da semana:": "Weekly peak:",
    "Vendas de Hoje": "Today's Sales",
    "Receita de Hoje": "Today's Revenue",
    "Total de vendas": "Total sales",
    "Total ganho": "Total earned",
    "Produtos registados": "Registered products",
    "Total de clientes": "Total customers",
    "Tá tudo em Dia?": "Everything up to date?",
    "Aqui está o resumo do seu negócio hoje.": "Here is your business summary for today.",
    "Painel Analítico & Relatórios": "Analytics & Reports",
    "Todo o Histórico": "All History",
    "Mês:": "Month:",
    "SMARTGEST | Relatório de Vendas": "SMARTGEST | Sales Report",
    "DOCUMENTO ANALÍTICO": "ANALYTICAL DOCUMENT",
    "Janeiro": "January",
    "Fevereiro": "February",
    "Março": "March",
    "Abril": "April",
    "Maio": "May",
    "Junho": "June",
    "Julho": "July",
    "Agosto": "August",
    "Setembro": "September",
    "Outubro": "October",
    "Novembro": "November",
    "Dezembro": "December",
    "Transações": "Transactions",
    "Faturação Mensal (Bruto)": "Monthly Revenue (Gross)",
    "Lucro Líquido Real": "Net Profit",
    "Gestão Turbinada": "Boosted Management",
    "para o teu Negócio": "for your Business",
    "Porquê escolher o SmartGest?": "Why choose SmartGest?",
    "Controlo de Inventário": "Inventory Control",
    "Faturação Rápida": "Fast Invoicing",
    "Relatórios Dinâmicos": "Dynamic Reports",
    "Desenvolvido para impulsionar a economia local": "Designed to boost the local economy",
    "Equipa de Desenvolvimento": "Development Team",
    "Precisa de Ajuda ou Suporte?": "Need Help or Support?",
    "Canais de Atendimento": "Support Channels",
    "Envie-nos uma Mensagem": "Send Us a Message",
    "Ajuda & Suporte Técnico": "Help & Technical Support",
    "ChatBot de IA": "AI Chatbot",
    "Telemóvel": "Mobile Phone",
    "Assunto": "Subject",
    "Selecione uma opção...": "Select an option...",
    "Dúvida sobre o Sistema": "System Question",
    "Reportar um Bug/Problema": "Report a Bug/Problem",
    "Parceria / Rede Cooperativa": "Partnership / Cooperative Network",
    "Outro Assunto": "Other",
    "Como podemos ajudar?": "How can we help?",
    "Precisas de assistência ou encontraste algum problema?": "Do you need assistance or have you found a problem?",
    "O nosso suporte técnico está pronto para te ajudar a configurar a plataforma, tirar dúvidas ou resolver anomalias operacionais no sistema.": "Our technical support team can help configure the platform, answer questions, and resolve operational issues.",
    "Terminal Telefónico": "Telephone",
    "Correio Eletrónico": "Email",
    "Opções SmartGest": "SmartGest Options",
    "Mercado de Fornecedores & Parceiros": "Supplier & Partner Marketplace",
    "Vitrine Comunitária - Rede Cooperativa": "Community Showcase - Cooperative Network",
    "Vaquinha - Compra Conjunta": "Group Fund - Joint Purchase",
    "Proximidade Local - Rede Cooperativa": "Local Connections - Cooperative Network",
    "Mercado de Fornecedores - Rede Cooperativa": "Supplier Marketplace - Cooperative Network",
    "Custos Partilhados - Rede Cooperativa": "Shared Costs - Cooperative Network",
    "Rede Cooperativa - Inovação": "Cooperative Network - Innovation",
    "Registo": "Registration",
    "Adicionar": "Add",
    "Eliminar": "Delete",
    "Em desenvolvimento": "Under development",
    "Todos os direitos reservados para": "All rights reserved to",
    "Portal de Ajuda": "Help Center",
    "Redefinir": "Reset",
    "Resultado de": "Result for",
    "Eficiência & Inovação": "Efficiency & Innovation",
    "Entrar no Sistema": "Enter the System",
    "O controlo total da tua empresa de forma simples e intuitiva. Automatiza as tuas vendas, monitoriza o stock real, gera relatórios financeiros num piscar de olhos e navegue na Rede Cooperativa.": "Simple, intuitive control of your business. Automate sales, monitor stock, generate financial reports instantly, and use the Cooperative Network.",
    "Uma arquitetura pensada para a realidade e crescimento do mercado nacional.": "An architecture designed for the needs and growth of the local market.",
    "Evita ruturas de stock com avisos automáticos de quantidades críticas e atualizações em tempo real.": "Prevent stock shortages with automatic low-stock alerts and real-time updates.",
    "Regista vendas instantaneamente, seleciona clientes e calcula margens de lucro sem complicações.": "Record sales instantly, select customers, and calculate profits with ease.",
    "Visualiza o gráfico de faturamento da tua semana, analisa os lucros líquidos mensalmente e realiza download do Relatório.": "View weekly revenue charts, analyze monthly net profit, and download reports.",
    "Uma funcionalidade nunca visto. Encontre fornecedores e parceiros confiáveis, realização de compra conjunta (Vaquinha) e muito mais.": "Find reliable suppliers and partners, organize group purchases, and more.",
    "Sabemos o quão dinâmico é o comércio e a gestão de infraestruturas. Por isso, criámos uma ferramenta adaptável, que suporta dados isolados por utilizador, múltiplos registos de IBAN bancários locais e uma interface limpa que corre perfeitamente em qualquer dispositivo, e sem esquecer da inovação que nenhum outro sistema possui, uma REDE COOPERATIVA, onde podes encontrar fornecedores confiáveis, realizar compras conjuntas (Vaquinha) e outras funcionalidades essencias para o teu negócio.": "We understand the changing needs of local commerce. SmartGest supports user-isolated data, multiple local bank accounts, and a responsive interface, alongside a Cooperative Network for finding suppliers and organizing group purchases.",
    "Uma ferramenta pensada para ajudar o teu negócio a crescer.": "A tool designed to help your business grow.",
    "Olá,": "Hello,",
    "! Tá tudo em Dia?": "! Everything up to date?",
    "Escala máxima: Dinâmica": "Maximum scale: Dynamic",
    "Seg": "Mon",
    "Ter": "Tue",
    "Qua": "Wed",
    "Qui": "Thu",
    "Sex": "Fri",
    "Sáb": "Sat",
    "Dom": "Sun",
    "Cliente Registado": "Registered Customer",
    "Consumidor Avulso": "Walk-in Customer",
    "ADICIONAR PRODUTO": "ADD PRODUCT",
    "Nenhum produto adicionado ainda.": "No products added yet.",
    "FINALIZAR VENDA": "COMPLETE SALE",
    "NOME": "NAME",
    "TELEFONE": "PHONE",
    "Indica um limite de estoque válido.": "Enter a valid stock threshold.",
    "O limite de estoque deve ser um número inteiro igual ou superior a zero.": "The stock threshold must be a non-negative whole number.",
    "Não foi possível identificar a conta atual.": "Could not identify the current account.",
    "Preencha todos os campos de senha.": "Complete all password fields.",
    "A senha atual está incorreta.": "The current password is incorrect.",
    "A nova senha e a confirmação não coincidem.": "The new password and confirmation do not match.",
    "A nova senha deve ser diferente da senha atual.": "The new password must differ from the current password.",


    "Canais diretos de suporte operacional do SmartGest.": "Suport Operational channel of SmartGest.",
    "Perguntas Frequentes (FAQ)": "Frenquentily Awnser and Question (FAQ)",
    "Como funciona a escolha entre Cliente Registado e Consumidor Avulso?": "How funcion the choise beetween Register Custumer and Walk-in-Custumer",
    "Na tela de Vendas, a escolha é obrigatória antes de adicionar itens ao carrinho para evitar lançamentos sem origem, ou seja, se não selecionares um tipo de comprador o processo não será efetuado!.": "Do",

    "Por que os dados mudam conforme o utilizador que faz login?": "DO",
    "Cada conta mantém produtos, clientes, vendas, IBANs e definições isolados por utilizador até à migração completa para MySQL.": "sdsdds",
    "O PDF dos relatórios não sai como esperado. O que rever?": "sfs",
    "Confirma o filtro mensal selecionado e se o navegador não bloqueou o download ou impressão do relatório.": "sdd",
    "Assistente Rápido (Frontend)": "Fast Assistent (Frontend)",
    "Ex.: como exportar PDF ou corrigir estoque?": "Ex.: how to export PDF or corrigir stock?",
    "Enviar": "Send",

    "Bem-vindo à Comunidade de Negócios": "Welcome the Comunited of Business",
};
const traducoesTextoEnPt = Object.fromEntries(
    Object.entries(traducoesTextoPtEn).map(([portugues, ingles]) => [ingles, portugues])
);

let idiomaInterfaceAtual = "pt";
let observadorIdiomaInterface = null;

function traduzirTextoInterface(no, idioma) {
    if (no.nodeType !== Node.TEXT_NODE || !no.nodeValue.trim()) return;
    if (no.parentElement && no.parentElement.closest('script, style')) return;

    const texto = no.nodeValue.trim().replace(/\s+/g, " ");
    const dicionario = idioma === "en" ? traducoesTextoPtEn : traducoesTextoEnPt;
    let traducao = dicionario[texto];

    if (!traducao && idioma === "en") {
        const totalProdutos = texto.match(/^Total de produtos: (\d+)$/);
        const produtosEncontrados = texto.match(/^Produtos encontrados: (\d+)$/);
        const unidades = texto.match(/^(\d+) unidades?$/);
        const analiseMensal = texto.match(/^Análise Mensal do Mês de (.+)$/);
        if (totalProdutos) traducao = `Total products: ${totalProdutos[1]}`;
        else if (produtosEncontrados) traducao = `Products found: ${produtosEncontrados[1]}`;
        else if (unidades) traducao = `${unidades[1]} unit${unidades[1] === "1" ? "" : "s"}`;
        else if (analiseMensal) traducao = `Monthly analysis for ${traducoesTextoPtEn[analiseMensal[1]] || analiseMensal[1]}`;
    } else if (!traducao && idioma === "pt") {
        const totalProdutos = texto.match(/^Total products: (\d+)$/);
        const produtosEncontrados = texto.match(/^Products found: (\d+)$/);
        const unidades = texto.match(/^(\d+) units?$/);
        const analiseMensal = texto.match(/^Monthly analysis for (.+)$/);
        if (totalProdutos) traducao = `Total de produtos: ${totalProdutos[1]}`;
        else if (produtosEncontrados) traducao = `Produtos encontrados: ${produtosEncontrados[1]}`;
        else if (unidades) traducao = `${unidades[1]} unidade${unidades[1] === "1" ? "" : "s"}`;
        else if (analiseMensal) traducao = `Análise Mensal do Mês de ${traducoesTextoEnPt[analiseMensal[1]] || analiseMensal[1]}`;
    }

    if (traducao) {
        const espacoInicial = no.nodeValue.match(/^\s*/)[0];
        const espacoFinal = no.nodeValue.match(/\s*$/)[0];
        no.nodeValue = `${espacoInicial}${traducao}${espacoFinal}`;
    }
}

function traduzirSubarvoreInterface(raiz, idioma) {
    if (raiz.nodeType === Node.TEXT_NODE) {
        traduzirTextoInterface(raiz, idioma);
        return;
    }

    if (raiz.nodeType !== Node.ELEMENT_NODE && raiz !== document) return;
    const walker = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
    let no;
    while ((no = walker.nextNode())) traduzirTextoInterface(no, idioma);

    if (raiz.querySelectorAll) {
        raiz.querySelectorAll('[placeholder], [title], [aria-label], [alt]').forEach(elemento => {
            ['placeholder', 'title', 'aria-label', 'alt'].forEach(atributo => {
                const valor = elemento.getAttribute(atributo);
                if (!valor) return;
                const dicionario = idioma === "en" ? traducoesTextoPtEn : traducoesTextoEnPt;
                if (dicionario[valor]) elemento.setAttribute(atributo, dicionario[valor]);
            });
        });
    }
}

function getConfigUsuario() {
    const usuario = getUsuarioAtivo();
    const configSalva = JSON.parse(localStorage.getItem(`smartgest_config_${usuario}`)) || {};
    const config = {
        modo: "padrao",
        idioma: "pt",
        limiteBaixoStock: 3,
        mostrarLucroRelatorios: true,
        ...configSalva
    };

    if (!["padrao", "white", "dark"].includes(config.modo)) config.modo = "padrao";
    if (!["pt", "en"].includes(config.idioma)) config.idioma = "pt";
    const limite = Number(config.limiteBaixoStock);
    config.limiteBaixoStock = Number.isInteger(limite) && limite >= 0 ? limite : 3;
    config.mostrarLucroRelatorios = config.mostrarLucroRelatorios !== false;
    return config;
}

function aplicarModoVisual(modo) {
    document.body.classList.remove("dark-mode", "light-mode");
    if (modo === "dark") {
        document.body.classList.add("dark-mode");
    } else if (modo === "white") {
        document.body.classList.add("light-mode");
    }
}

function aplicarIdiomaInterface(idioma) {
    idiomaInterfaceAtual = traducoesSmartGest[idioma] ? idioma : "pt";
    document.documentElement.lang = idiomaInterfaceAtual === "en" ? "en" : "pt-PT";
    const dicionario = idiomaInterfaceAtual === "en" ? traducoesTextoPtEn : traducoesTextoEnPt;
    if (dicionario[document.title]) document.title = dicionario[document.title];
    traduzirSubarvoreInterface(document.body, idiomaInterfaceAtual);

    if (!observadorIdiomaInterface && document.body) {
        observadorIdiomaInterface = new MutationObserver(mudancas => {
            mudancas.forEach(mudanca => {
                if (mudanca.type === "characterData") {
                    traduzirTextoInterface(mudanca.target, idiomaInterfaceAtual);
                } else {
                    mudanca.addedNodes.forEach(no => traduzirSubarvoreInterface(no, idiomaInterfaceAtual));
                }
            });
        });
        observadorIdiomaInterface.observe(document.body, {
            childList: true,
            characterData: true,
            subtree: true
        });
    }
}

function aplicarConfiguracoesSalvas() {
    const cfg = getConfigUsuario();
    aplicarModoVisual(cfg.modo);
    aplicarIdiomaInterface(cfg.idioma);

    const selectModo = document.getElementById("config-modo");
    const selectIdioma = document.getElementById("config-idioma");
    const limiteInput = document.getElementById("config-limite-stock");
    const mostrarLucroInput = document.getElementById("config-mostrar-lucro");

    if (selectModo) selectModo.value = cfg.modo;
    if (selectIdioma) selectIdioma.value = cfg.idioma;
    if (limiteInput) limiteInput.value = cfg.limiteBaixoStock;
    if (mostrarLucroInput) mostrarLucroInput.checked = cfg.mostrarLucroRelatorios;
    renderRegistoAtividade();
}

function mostrarToastConfig(mensagem, tipo = "success") {
    const toast = document.createElement('div');
    toast.style.position = 'fixed';
    toast.style.top = '20px';
    toast.style.right = '20px';
    toast.style.backgroundColor = tipo === "error" ? '#ef4444' : '#10b981';
    toast.style.color = '#ffffff';
    toast.style.padding = '12px 24px';
    toast.style.borderRadius = '8px';
    toast.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.15)';
    toast.style.zIndex = '10000';
    toast.style.fontWeight = '600';
    toast.style.fontSize = '0.9rem';
    toast.style.display = 'flex';
    toast.style.alignItems = 'center';
    toast.style.gap = '8px';
    toast.style.transition = 'all 0.3s ease';

    const icone = tipo === "error" ? "fa-circle-exclamation" : "fa-circle-check";
    toast.innerHTML = `<i class="fa-solid ${icone}"></i> ${mensagem}`;
    document.body.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(-10px)';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

function salvarConfiguracoes() {
    const usuario = getUsuarioAtivo();
    const configAtual = getConfigUsuario();
    const limiteInput = document.getElementById("config-limite-stock");
    if (limiteInput && limiteInput.value.trim() === "") {
        mostrarToastConfig("Indica um limite de estoque válido.", "error");
        return;
    }

    const limiteBaixoStock = limiteInput ? Number(limiteInput.value) : configAtual.limiteBaixoStock;
    if (!Number.isInteger(limiteBaixoStock) || limiteBaixoStock < 0) {
        mostrarToastConfig("O limite de estoque deve ser um número inteiro igual ou superior a zero.", "error");
        return;
    }

    const modo = document.getElementById("config-modo")?.value || configAtual.modo;
    const idioma = document.getElementById("config-idioma")?.value || configAtual.idioma;
    const mostrarLucroInput = document.getElementById("config-mostrar-lucro");

    const novaConfig = {
        ...configAtual,
        modo,
        idioma,
        limiteBaixoStock,
        mostrarLucroRelatorios: mostrarLucroInput
            ? mostrarLucroInput.checked
            : configAtual.mostrarLucroRelatorios
    };
    localStorage.setItem(`smartgest_config_${usuario}`, JSON.stringify(novaConfig));
    registrarAtividade(usuario, { ultimaAlteracaoConfiguracoes: new Date().toISOString() });

    aplicarModoVisual(modo);
    aplicarIdiomaInterface(idioma);
    renderRegistoAtividade();
    renderRelatorios();

    const dict = traducoesSmartGest[idioma] || traducoesSmartGest.pt;
    mostrarToastConfig(dict.msgConfigSalva);
}

function getRegistoAtividade(usuario = getUsuarioAtivo()) {
    return JSON.parse(localStorage.getItem(`smartgest_registo_${usuario}`)) || {};
}

function registrarAtividade(usuario, alteracoes) {
    const registo = { ...getRegistoAtividade(usuario), ...alteracoes };
    localStorage.setItem(`smartgest_registo_${usuario}`, JSON.stringify(registo));
    renderRegistoAtividade();
}

function renderRegistoAtividade() {
    const elemento = document.getElementById("config-registo-atividade");
    if (!elemento) return;

    const registo = getRegistoAtividade();
    const formatarData = data => data
        ? new Date(data).toLocaleString(idiomaInterfaceAtual === "en" ? "en-GB" : "pt-PT")
        : "—";
    elemento.textContent = `${idiomaInterfaceAtual === "en" ? "Last settings change" : "Última alteração das definições"}: ${formatarData(registo.ultimaAlteracaoConfiguracoes)} | ${idiomaInterfaceAtual === "en" ? "Last access" : "Último acesso"}: ${formatarData(registo.ultimoAcesso)}`;
}

function guardarSegurancaConta() {
    const usuario = getUsuarioAtivo();
    const conta = usuariosPermitidos[usuario];
    const senhaAtual = document.getElementById("senha-atual").value;
    const novaSenha = document.getElementById("nova-senha").value;
    const confirmarSenha = document.getElementById("confirmar-senha").value;
    const senhaGuardada = localStorage.getItem(`smartgest_seguranca_${usuario}`);

    if (!conta) {
        mostrarToastConfig("Não foi possível identificar a conta atual.", "error");
        return;
    }

    if (senhaGuardada) conta.senha = senhaGuardada;

    if (!senhaAtual || !novaSenha || !confirmarSenha) {
        mostrarToastConfig("Preencha todos os campos de senha.", "error");
        return;
    }

    if (senhaAtual !== conta.senha) {
        mostrarToastConfig("A senha atual está incorreta.", "error");
        return;
    }

    if (novaSenha !== confirmarSenha) {
        mostrarToastConfig("A nova senha e a confirmação não coincidem.", "error");
        return;
    }

    if (novaSenha === senhaAtual) {
        mostrarToastConfig("A nova senha deve ser diferente da senha atual.", "error");
        return;
    }

    localStorage.setItem(`smartgest_seguranca_${usuario}`, novaSenha);
    conta.senha = novaSenha;
    sessionStorage.setItem("usuario_sessao", JSON.stringify(conta));
    registrarAtividade(usuario, { ultimaAlteracaoSenha: new Date().toISOString() });

    document.getElementById("senha-atual").value = "";
    document.getElementById("nova-senha").value = "";
    document.getElementById("confirmar-senha").value = "";
    mostrarToastConfig(traducoesSmartGest[idiomaInterfaceAtual].msgSegurancaSalva);
}

function bloquearSessao() {
    handleLogout();
}

function exportarDadosUsuario() {
    const usuario = getUsuarioAtivo();
    const backup = {
        usuario,
        exportadoEm: new Date().toISOString(),
        produtos,
        clientes,
        vendas,
        perfil: JSON.parse(localStorage.getItem(`smartgest_perfil_${usuario}`) || '{}'),
        ibans: getIbans(),
        preferencias: getConfigUsuario()
    };
    const ficheiro = new Blob([JSON.stringify(backup, null, 2)], {
        type: "application/json;charset=utf-8"
    });
    const url = URL.createObjectURL(ficheiro);
    const link = document.createElement("a");
    link.href = url;
    link.download = `smartgest-backup-${usuario}-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    mostrarToastConfig("Dados locais exportados com sucesso.");
}

function limparDadosLocaisUsuario() {
    const usuario = getUsuarioAtivo();
    const primeiraConfirmacao = window.confirm(
        idiomaInterfaceAtual === "en"
            ? "This will delete this account's local products, customers, sales, IBANs and preferences. Continue?"
            : "Isto vai apagar os produtos, clientes, vendas, IBANs e preferências locais desta conta. Continuar?"
    );
    if (!primeiraConfirmacao) return;

    const segundaConfirmacao = window.confirm(
        idiomaInterfaceAtual === "en"
            ? "Confirm again: this cannot be undone and also removes the locally changed password."
            : "Confirma novamente: esta ação não pode ser desfeita e também remove a senha alterada localmente."
    );
    if (!segundaConfirmacao) return;

    [
        `vendas_produtos_${usuario}`,
        `vendas_clientes_${usuario}`,
        `vendas_historico_${usuario}`,
        `ibans_${usuario}`,
        `smartgest_ibans_${usuario}`,
        `smartgest_perfil_${usuario}`,
        `smartgest_config_${usuario}`,
        `smartgest_seguranca_${usuario}`,
        `smartgest_registo_${usuario}`
    ].forEach(chave => localStorage.removeItem(chave));

    localStorage.setItem(`vendas_produtos_${usuario}`, "[]");
    localStorage.setItem(`vendas_clientes_${usuario}`, "[]");
    localStorage.setItem(`vendas_historico_${usuario}`, "[]");
    localStorage.setItem(`ibans_${usuario}`, "[]");
    produtos = [];
    clientes = [];
    vendas = [];

    if (usuariosPermitidos[usuario] && senhasPadraoUsuarios[usuario]) {
        usuariosPermitidos[usuario].senha = senhasPadraoUsuarios[usuario];
        sessionStorage.setItem("usuario_sessao", JSON.stringify(usuariosPermitidos[usuario]));
    }
    const agora = new Date().toISOString();
    registrarAtividade(usuario, {
        ultimaLimpezaLocal: agora,
        ultimaAlteracaoConfiguracoes: agora,
        ultimoAcesso: agora
    });
    mostrarToastConfig("Dados locais limpos. A página será atualizada.");
    setTimeout(() => window.location.reload(), 1600);
}