/*
 * Los temas del reproductor. Para sumar uno: el archivo va en public/musica y acá su ficha.
 * `onda` es el volumen a lo largo del tema, de 0 a z. `baila` son los segundos con batería.
 */
export const temas = [
  {
    titulo: 'First light', archivo: '/musica/first-light.m4a', dura: 98.6, bpm: 0, baila: [0, 0],
    onda: 'dd97f976da78b765jcdfjbghodlhrffcnimjiaaenplhc98ajciokeiprjqnpgcjpjvtpgcmqnosjdfkqlzwtmzzyuntpilztryyslstvppulilnjdnmfdeogfgohhdokjioedapkngkkndanojic84110000000',
  },
  {
    titulo: 'Morning walk', archivo: '/musica/morning-walk.m4a', dura: 88, bpm: 80, baila: [12, 78],
    onda: 'gb777cd8485d8465a9437dqkhmjrmlennoifmiskkgmppoirltpoknqpnfrksmmmnvrnepstlojnxwojpopjorovqnfpuqpimmzsoklqooiultrmklropfskqnjljsoodumtolmmrnngqmojighomidpf0000000',
  },
  {
    titulo: 'One clean cut', archivo: '/musica/one-clean-cut.m4a', dura: 84.4, bpm: 118, baila: [16.27, 77.3],
    onda: '122122222222222476767777677888cedebccccccccdcdddddccccefeceehzviiehghfgfgfghgfgigighfgffggfggggifgggfgehfggfghifhghfgfgfgfgggghhfgggffehghhffefcdcd87777888200000',
  },
  {
    titulo: 'Asleep at 4 AM', archivo: '/musica/asleep-at-4-am.m4a', dura: 87, bpm: 0, baila: [0, 0],
    onda: '027binpusrptprsmpmjotusqtturpqokgjltywvsrsvssrqlossvuvvwvvurrlknrpurrqsposnlliltrnromspmqokknptxwtswvxvtoiiitstturqvsorohjluwzvvsstrvqpmmrvrpstpsvqqme6200000000',
  },
];
export const minutos = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
