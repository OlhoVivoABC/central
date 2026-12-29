// Ligação do site com o Firebase (projeto Central Pedidos).
// Esta chave é pública por natureza: quem protege os pedidos são as regras (firestore.rules).
const firebaseConfig = {
  apiKey: "AIzaSyCNKA1Zm5QJUwmG8-lhUgbDS4wjKdEE9ww",
  authDomain: "central-pedidos-25002.firebaseapp.com",
  projectId: "central-pedidos-25002",
  storageBucket: "central-pedidos-25002.firebasestorage.app",
  messagingSenderId: "144492790795",
  appId: "1:144492790795:web:826b6b009633a91d25f30e"
};

// Quem lê os pedidos. Se trocar aqui, troque também no firestore.rules.
const EMAIL_GESTOR = "olhovivoabcmogi@gmail.com";
