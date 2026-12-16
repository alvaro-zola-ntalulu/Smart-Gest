// Banco de dados de utilizadores permitidos
const usuariosPermitidos = {
    "alvaro": { senha: "admin2026", nome: "Álvaro Zola Ntalulu", inicial: "AN" },
    "francisco": { senha: "vendas123", nome: "Francisco Gamboa", inicial: "FG" }
};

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
window.onload = function() {
    // 1. Garante o carregamento dos dados certos antes de tudo
    carregarDadosDoUsuario();
    aplicarConfiguracoesSalvas();

    const path = window.location.pathname;
    const paginaAtual = path.substring(path.lastIndexOf('/') + 1);

    // 2. Bloqueia a execução do renderHeaderUsuario se estiver no index ou no login
    if (paginaAtual !== "index.html" && paginaAtual !== "" && paginaAtual !== "login.html") {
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
};

function renderHeaderUsuario() {
    const usuarioLogado = JSON.parse(sessionStorage.getItem('usuario_sessao'));
    
    if (!usuarioLogado) {
        window.location.href = 'index.html';
        return;
    }

    const elemDropdownName = document.getElementById('dropdown-user-name');
    const elemWelcomeName = document.getElementById('welcome-name');
    const elemAvatar = document.getElementById('user-avatar');

    if (elemDropdownName) elemDropdownName.innerText = usuarioLogado.nome;
    if (elemWelcomeName) elemWelcomeName.innerText = usuarioLogado.nome;
    if (elemAvatar) elemAvatar.innerText = usuarioLogado.inicial;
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

    if (usuariosPermitidos[userIn] && usuariosPermitidos[userIn].senha === passIn) {
        if (errorDiv) errorDiv.classList.add('hidden');
        
        sessionStorage.setItem('usuario_sessao', JSON.stringify(usuariosPermitidos[userIn]));
        localStorage.setItem('usuario_logado', userIn);
        
        window.location.href = 'dashboard.html';
    } else {
        if (errorDiv) errorDiv.classList.remove('hidden');
        document.getElementById('password').value = "";
    }
}

function handleLogout() {
    sessionStorage.removeItem('usuario_sessao');
    localStorage.removeItem('usuario_logado');
    window.location.href = 'index.html';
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
        const iconColors = ["bg-danger-icon", "bg-warning-icon", "bg-info-icon"];

        produtos.forEach(p => {
            if(p.stock <= 3) {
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

    const filtroSelecionado = filterInput.value;
    tbody.innerHTML = "";

    let faturadoTotal = 0;
    let lucroTotal = 0;
    let totalTransacoesCount = 0;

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
            // Cobertura dupla para mapear corretamente o lucro ('lucro' ou 'lucru')
            let lucroItem = 0;
            if (v.lucro !== undefined) {
                lucroItem = v.lucro;
            } else if (v.lucru !== undefined) {
                lucroItem = v.lucru;
            } else {
                lucroItem = Math.round(v.total * 0.25);
            }
            
            lucroTotal += lucroItem;
            totalTransacoesCount++;

            tbody.innerHTML += `
                <tr>
                    <td>${v.data}</td>
                    <td>${v.cliente}</td>
                    <td>${v.produto}</td>
                    <td>${v.quantidade}</td>
                    <td><strong>${v.total.toLocaleString('pt-PT')} Kz</strong></td>
                    <td class="text-green"><strong>${lucroItem.toLocaleString('pt-PT')} Kz</strong></td>
                </tr>
            `;
        }
    });

    document.getElementById('rep-vendas-count').innerText = totalTransacoesCount;
    document.getElementById('rep-receita-count').innerText = faturadoTotal.toLocaleString('pt-PT') + " Kz";
    document.getElementById('rep-lucro-count').innerText = lucroTotal.toLocaleString('pt-PT') + " Kz";

    if (totalTransacoesCount === 0) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:#94a3b8; padding: 20px;">Nenhum registo de venda encontrado para o período selecionado.</td></tr>`;
    }
}

// GERENCIAMENTO DE IBANS EXCLUSIVOS
function getIbans() {
    const usuario = getUsuarioAtivo();
    const ibans = localStorage.getItem(`ibans_${usuario}`);
    
    return ibans ? JSON.parse(ibans) : [
        { banco: "BAI", numero: "AO06 0040 0000 1234 5678 9012 3" }
    ];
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
        alert("Preencha o Nome do Banco e o IBAN!");
        return;
    }

    const ibans = getIbans();
    ibans.push({ banco: banco, numero: numero });
    
    const usuario = getUsuarioAtivo();
    localStorage.setItem(`ibans_${usuario}`, JSON.stringify(ibans));
    
    bancoInput.value = "";
    numeroInput.value = "";
    updateIbanDisplays();
}

function removeIban(index) {
    if (confirm("Tens a certeza que desejas remover este IBAN?")) {
        const ibans = getIbans();
        ibans.splice(index, 1);
        
        const usuario = getUsuarioAtivo();
        localStorage.setItem(`ibans_${usuario}`, JSON.stringify(ibans));
        updateIbanDisplays();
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
        msgConfigSalva: "Definições guardadas com sucesso!"
    },
    en: {
        tituloConfig: "System Settings",
        subtituloConfig: "Configure the basic behavior of your sales platform.",
        labelModo: "Mode",
        labelIdioma: "Language",
        btnGuardarConfig: "Save Settings",
        msgConfigSalva: "Settings saved successfully!"
    }
};

function getConfigUsuario() {
    const usuario = getUsuarioAtivo();
    return JSON.parse(localStorage.getItem(`smartgest_config_${usuario}`)) || {
        modo: "padrao",
        idioma: "pt"
    };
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
    const dict = traducoesSmartGest[idioma] || traducoesSmartGest.pt;

    const h2Config = document.querySelector("#tab-configuracoes .section-header h2");
    const pConfig = document.querySelector("#tab-configuracoes .form-card p");
    const lblModo = document.querySelector('label[for="config-modo"]');
    const lblIdioma = document.querySelector('label[for="config-idioma"]');
    const btnGuardar = document.querySelector('#tab-configuracoes button[onclick="salvarConfiguracoes()"]');

    if (h2Config) h2Config.innerHTML = `<i class="fa-solid fa-gear text-blue"></i> ${dict.tituloConfig}`;
    if (pConfig) pConfig.innerText = dict.subtituloConfig;
    if (lblModo) lblModo.innerText = dict.labelModo;
    if (lblIdioma) lblIdioma.innerText = dict.labelIdioma;
    if (btnGuardar) btnGuardar.innerHTML = `<i class="fa-solid fa-floppy-disk"></i> ${dict.btnGuardarConfig}`;
}

function aplicarConfiguracoesSalvas() {
    const cfg = getConfigUsuario();
    aplicarModoVisual(cfg.modo);
    aplicarIdiomaInterface(cfg.idioma);

    const selectModo = document.getElementById("config-modo");
    const selectIdioma = document.getElementById("config-idioma");

    if (selectModo) selectModo.value = cfg.modo;
    if (selectIdioma) selectIdioma.value = cfg.idioma;
}

function mostrarToastConfig(mensagem) {
    const toast = document.createElement('div');
    toast.style.position = 'fixed';
    toast.style.top = '20px';
    toast.style.right = '20px';
    toast.style.backgroundColor = '#10b981';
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

    toast.innerHTML = `<i class="fa-solid fa-circle-check"></i> ${mensagem}`;
    document.body.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(-10px)';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

function salvarConfiguracoes() {
    const usuario = getUsuarioAtivo();
    const modo = document.getElementById("config-modo")?.value || "padrao";
    const idioma = document.getElementById("config-idioma")?.value || "pt";

    const novaConfig = { modo, idioma };
    localStorage.setItem(`smartgest_config_${usuario}`, JSON.stringify(novaConfig));

    aplicarModoVisual(modo);
    aplicarIdiomaInterface(idioma);

    const dict = traducoesSmartGest[idioma] || traducoesSmartGest.pt;
    mostrarToastConfig(dict.msgConfigSalva);
}


// Executa a atualização automaticamente sempre que o dashboard.html terminar de carregar o DOM
document.addEventListener("DOMContentLoaded", function() {
    // Verifica se os elementos do dashboard estão presentes na página ativa
    if (document.getElementById('dash-receita-total') || document.getElementById('dash-vendas-qtd')) {
        renderizarMetricasDashboard();
    }
});

