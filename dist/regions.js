export const regions = {
  cerebrum: {
    name: 'Cerebrum', location: 'Largest part of the brain',
    explanation: 'The cerebrum supports thinking, memory, language, sensation, and voluntary movement.',
    example: 'To understand a joke, you use networks that help recognize words, recall context, and infer what the speaker meant.',
    question: 'Which task relies heavily on networks in the cerebrum?',
    options: ['Setting body temperature', 'Interpreting a joke', 'Keeping your heartbeat steady'], correct: 1
  },
  cerebellum: {
    name: 'Cerebellum', location: 'Lower back of the brain',
    explanation: 'The cerebellum helps coordinate the timing and precision of movement. It also contributes to balance and motor learning.',
    example: 'When you reach for a cup, the cerebellum helps make the motion smooth and accurate.',
    question: 'What is a key role of the cerebellum?',
    options: ['Coordinating movement and balance', 'Regulating hunger', 'Relaying most sensory signals'], correct: 0
  },
  stem: {
    name: 'Brainstem', location: 'Base of the brain',
    explanation: 'The brainstem connects the brain to the spinal cord and helps regulate breathing, heart rate, and alertness.',
    example: 'Your brainstem helps maintain your breathing rhythm while you sleep.',
    question: 'Which function is partly regulated by the brainstem?',
    options: ['Understanding sarcasm', 'Remembering a phone number', 'Maintaining a breathing rhythm'], correct: 2
  },
  thalamus: {
    name: 'Thalamus', location: 'Deep inside the brain',
    explanation: 'The thalamus routes most kinds of sensory information to the cerebral cortex and also plays roles in movement, attention, and sleep.',
    example: 'Signals from your ears pass through part of the thalamus on their way to the auditory cortex.',
    question: 'What is one job of the thalamus?',
    options: ['Making movement smooth', 'Routing most sensory signals to the cortex', 'Setting body temperature'], correct: 1
  },
  hypothalamus: {
    name: 'Hypothalamus', location: 'Below the thalamus',
    explanation: 'The hypothalamus helps regulate body temperature, hunger, thirst, and hormone release through its connections with the pituitary gland.',
    example: 'When you overheat, the hypothalamus helps trigger responses such as sweating.',
    question: 'Which response does the hypothalamus help regulate?',
    options: ['Inferring the meaning of a joke', 'Recognizing the shape of an object', 'Sweating when your body gets too warm'], correct: 2
  }
};

Object.assign(regions, {
  frontal: {
    name: 'Frontal lobe', location: 'Front of the cerebrum',
    explanation: 'The frontal lobe helps plan actions, control voluntary movement, and use language. Parts of the left frontal lobe contribute to producing speech and selecting words.',
    example: 'You use frontal networks when choosing the words for a reply.',
    question: 'Which activity depends on frontal networks?',
    options: ['Planning a reply', 'Relaying most sensory signals', 'Regulating thirst'], correct: 0
  },
  parietal: {
    name: 'Parietal lobe', location: 'Upper back of the cerebrum',
    explanation: 'The parietal lobe helps process touch and combine sensory information to locate objects and guide movement.',
    example: 'It helps you reach toward an object you can see.',
    question: 'Which information does the parietal lobe help combine?',
    options: ['Signals that regulate hunger', 'Touch and spatial information', 'Signals that control heart rate'], correct: 1
  },
  temporal: {
    name: 'Temporal lobe', location: 'Side of the cerebrum',
    explanation: 'The temporal lobe supports hearing, memory, and aspects of language comprehension.',
    example: 'Temporal networks help you recognize words you hear in conversation.',
    question: 'Which function involves the temporal lobe?',
    options: ['Controlling thirst', 'Maintaining breathing rhythm', 'Recognizing spoken words'], correct: 2
  },
  occipital: {
    name: 'Occipital lobe', location: 'Back of the cerebrum',
    explanation: 'The occipital lobe contains visual areas that begin processing features such as edges, shapes, and motion.',
    example: 'Visual areas help you detect the letters on a page.',
    question: 'Which kind of information is central to the occipital lobe?',
    options: ['Visual information', 'Hunger signals', 'Heartbeat rhythm'], correct: 0
  }
});
