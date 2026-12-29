/* Cole aqui o bloco firebaseConfig do projeto criado para os pedidos (veja o LEIA-ME-PEDIDOS.txt).
   Estes valores são públicos por natureza: quem protege os pedidos são as regras do firestore.rules.
   Enquanto estiver vazio, o botão "Quero pedir uma automação" não aparece no site. */
const firebaseConfig = {
  apiKey: "",
  authDomain: "",
  projectId: "",
  storageBucket: "",
  messagingSenderId: "",
  appId: ""
};

// Quem lê os pedidos. Se trocar aqui, troque também no firestore.rules.
const EMAIL_GESTOR = "olhovivoabcmogi@gmail.com";
