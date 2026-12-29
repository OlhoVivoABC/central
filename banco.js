/* Conversa com o Firebase (Firestore e login) sem baixar o SDK.
   Com ?exemplo no endereço, tudo funciona com dados inventados e nada é enviado. */
const banco = (() => {
  const exemplo = new URLSearchParams(location.search).has('exemplo');
  const {apiKey, projectId} = firebaseConfig, ligado = !!(apiKey && projectId);
  const DOCS = `projects/${projectId}/databases/(default)/documents`, FS = 'https://firestore.googleapis.com/v1/', ID = 'https://identitytoolkit.googleapis.com/v1/accounts:';
  const STATUS = {novo: 'Novo', analise: 'Em análise', fazendo: 'Fazendo', pronto: 'Pronto', recusado: 'Não vai ser feito'};
  const FALHAS = {
    INVALID_LOGIN_CREDENTIALS: 'E-mail ou senha incorretos.', INVALID_PASSWORD: 'E-mail ou senha incorretos.', EMAIL_NOT_FOUND: 'E-mail ou senha incorretos.', INVALID_EMAIL: 'Confira o e-mail.',
    EMAIL_EXISTS: 'Este acesso já foi criado. Use Entrar ou Esqueci a senha.', WEAK_PASSWORD: 'A senha precisa ter pelo menos 6 caracteres.', MISSING_PASSWORD: 'Digite a senha.',
    TOO_MANY_ATTEMPTS_TRY_LATER: 'Muitas tentativas. Espere alguns minutos.', OPERATION_NOT_ALLOWED: 'O login por e-mail e senha ainda não foi ativado no Firebase.', CONFIGURATION_NOT_FOUND: 'O login ainda não foi ativado no Firebase.'
  };
  let sessao = null;
  try{ sessao = JSON.parse(sessionStorage.getItem('pedidos-sessao')); }catch{}
  const lembra = s => { sessao = s; try{ s ? sessionStorage.setItem('pedidos-sessao', JSON.stringify(s)) : sessionStorage.removeItem('pedidos-sessao'); }catch{} };

  async function chama(url, corpo, token, metodo = 'POST'){
    let r;
    try{ r = await fetch(url, {method: metodo, headers: {'Content-Type': 'application/json', ...(token ? {Authorization: 'Bearer ' + token} : {})}, body: corpo ? JSON.stringify(corpo) : undefined}); }
    catch{ throw new Error('Sem conexão. O que você escreveu continua aqui; tente de novo.'); }
    const j = await r.json().catch(() => ({}));
    if(r.ok) return j;
    const e = (Array.isArray(j) ? j[0] : j).error || {}, cod = String(e.message || '').split(' ')[0];
    const x = new Error(FALHAS[cod] || (r.status === 403 ? 'O Firebase recusou. Confira se as regras foram publicadas.' : r.status === 429 ? 'O limite de hoje foi atingido. Tente amanhã.' : 'Não deu certo agora. Tente de novo em alguns minutos.'));
    x.status = r.status; throw x;
  }
  async function token(){
    if(!sessao) throw Object.assign(new Error('Entre de novo.'), {status: 401});
    if(Date.now() > sessao.ate){
      const r = await chama('https://securetoken.googleapis.com/v1/token?key=' + apiKey, {grant_type: 'refresh_token', refresh_token: sessao.renova}).catch(x => { if(x.status){ lembra(null); x.status = 401; x.message = 'Sua sessão terminou. Entre de novo.'; } throw x; });
      lembra({id: r.id_token, renova: r.refresh_token, ate: Date.now() + (r.expires_in - 120) * 1000});
    }
    return sessao.id;
  }
  const id = () => [...crypto.getRandomValues(new Uint8Array(20))].map(b => 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'[b % 62]).join('');
  const T = s => ({stringValue: s});

  const real = {
    async pede(p){
      await chama(`${FS}${DOCS}:commit?key=${apiKey}`, {writes: [{
        update: {name: `${DOCS}/pedidos/${id()}`, fields: {texto: T(p.texto), nome: T(p.nome), contato: T(p.contato), status: T('novo')}},
        updateTransforms: [{fieldPath: 'criadoEm', setToServerValue: 'REQUEST_TIME'}], currentDocument: {exists: false}
      }]});
    },
    // devolve true se entrou; false se falta confirmar o e-mail
    async entra(email, password){
      const r = await chama(ID + 'signInWithPassword?key=' + apiKey, {email, password, returnSecureToken: true});
      const u = (await chama(ID + 'lookup?key=' + apiKey, {idToken: r.idToken})).users[0];
      if(!u.emailVerified){ await chama(ID + 'sendOobCode?key=' + apiKey, {requestType: 'VERIFY_EMAIL', idToken: r.idToken}); return false; }
      if(u.email.toLowerCase() !== EMAIL_GESTOR) throw new Error('Este e-mail não tem acesso aos pedidos.');
      lembra({id: r.idToken, renova: r.refreshToken, ate: Date.now() + (r.expiresIn - 120) * 1000}); return true;
    },
    async cria(email, password){
      if(email.toLowerCase() !== EMAIL_GESTOR) throw new Error('Este e-mail não tem acesso aos pedidos.');
      const r = await chama(ID + 'signUp?key=' + apiKey, {email, password, returnSecureToken: true});
      await chama(ID + 'sendOobCode?key=' + apiKey, {requestType: 'VERIFY_EMAIL', idToken: r.idToken});
    },
    esqueci: email => chama(ID + 'sendOobCode?key=' + apiKey, {requestType: 'PASSWORD_RESET', email}),
    async lista(){
      const r = await chama(`${FS}${DOCS}:runQuery`, {structuredQuery: {from: [{collectionId: 'pedidos'}], orderBy: [{field: {fieldPath: 'criadoEm'}, direction: 'DESCENDING'}], limit: 500}}, await token());
      return r.filter(x => x.document).map(({document: d}) => ({id: d.name.split('/').pop(), texto: d.fields.texto.stringValue, nome: d.fields.nome.stringValue, contato: d.fields.contato.stringValue, status: d.fields.status.stringValue, quando: new Date(d.fields.criadoEm.timestampValue)}));
    },
    async muda(i, status){ await chama(`${FS}${DOCS}/pedidos/${i}?updateMask.fieldPaths=status&currentDocument.exists=true`, {fields: {status: T(status)}}, await token(), 'PATCH'); },
    async apaga(i){ await chama(`${FS}${DOCS}/pedidos/${i}`, null, await token(), 'DELETE'); },
    sai(){ lembra(null); }, dentro: () => !!sessao
  };
  const h = n => new Date(Date.now() - n * 36e5);
  let falsos = [
    {id: 'a', nome: 'Pessoa Um', contato: 'pessoa.um@exemplo.com', status: 'novo', quando: h(2), texto: 'Todo dia copio os números de três planilhas para montar o resumo da manhã.\nQueria só colocar os arquivos numa pasta e receber o resumo pronto.'},
    {id: 'b', nome: 'Pessoa Dois', contato: '(11) 90000-0000', status: 'analise', quando: h(27), texto: 'Um aviso quando um caso passar de 48 horas sem atualização.'},
    {id: 'c', nome: 'Pessoa Três', contato: 'pessoa.tres@exemplo.com', status: 'pronto', quando: h(120), texto: 'Juntar as exportações do mês em uma planilha só, sem abrir uma por uma.'}
  ], entrou = true;
  const falso = {pede: async () => new Promise(r => setTimeout(r, 500)), entra: async () => (entrou = true), cria: async () => {}, esqueci: async () => {}, lista: async () => falsos.map(p => ({...p})),
    muda: async (i, s) => { falsos.find(p => p.id === i).status = s; }, apaga: async i => { falsos = falsos.filter(p => p.id !== i); }, sai(){ entrou = false; }, dentro: () => entrou};
  return {...(exemplo ? falso : real), ligado, exemplo, STATUS};
})();
