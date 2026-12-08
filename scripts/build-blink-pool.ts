/**
 * Build public/data/blink/tech-pages.json (~500 curated Wikipedia pages on
 * tech facts, famous software bugs, CS theory, internet protocols, hardware,
 * cryptography, AI milestones, and engineering laws) using MediaWiki's batch
 * query API (50 titles/request) so zero requests get rate-limited.
 *
 * Usage: npx tsx scripts/build-blink-pool.ts
 */
import fs from 'node:fs';
import path from 'node:path';

export interface BlinkWikiEntry {
  id: string;
  title: string;
  extract: string;
  thumbnail: string | null;
  thumbWidth?: number;
  thumbHeight?: number;
  url: string;
  topic: string;
}

const CANDIDATES: Record<string, string[]> = {
  'Bugs & Hacks': [
    'Therac-25', 'Ariane_5_flight_501', 'Pentium_FDIV_bug', 'Mars_Climate_Orbiter',
    'Year_2000_problem', 'Year_2038_problem', 'Morris_worm', 'Stuxnet', 'Heartbleed',
    'Log4Shell', '2024_CrowdStrike-related_IT_outages', 'Meltdown_(security_vulnerability)',
    'Spectre_(security_vulnerability)', 'Row_hammer', 'Shellshock_(software_bug)',
    'ILOVEYOU', 'WannaCry_ransomware_attack', 'NotPetya', 'SolarWinds_hack',
    'Fast_inverse_square_root', "Duff's_device", 'Fork_bomb', 'Zip_bomb',
    'Billion_laughs_attack', 'ReDoS', 'Buffer_overflow', 'Integer_overflow',
    'Race_condition', 'Deadlock_(computer_science)', 'Heisenbug', 'Priority_inversion',
    'Patriot_missile_failure', 'Knight_Capital_Group', 'Northeast_blackout_of_2003',
    'Boeing_737_MAX_groundings', 'AT&T_long_distance_network_crash', 'Debian_OpenSSL_weak_PRNG',
    'Apple_goto_fail', 'Npm_left-pad_incident', 'XZ_Utils_backdoor', 'Pegasus_(spyware)',
    'BlueKeep', 'EternalBlue', 'Conficker', 'Mirai_(malware)', 'SQL_injection',
    'Cross-site_scripting', 'Clickjacking', 'Cross-site_request_forgery', 'Session_fixation',
    'DNS_spoofing', 'BGP_hijacking', 'Man-in-the-middle_attack', 'Padding_oracle_attack',
    'BEAST_(attack)', 'POODLE', 'KRACK', 'Downfall_(security_vulnerability)',
    'Zenbleed', 'BadUSB', 'Evil_maid_attack', 'Rubber-hose_cryptanalysis',
    'Supply_chain_attack', 'Watering_hole_attack', 'Phishing', 'Spear_phishing',
    'Typosquatting', 'IDN_homograph_attack', 'Time-of-check_to_time-of-use', 'Null_pointer',
    'Dangling_pointer', 'Memory_leak', 'Stack_overflow', 'Off-by-one_error',
    'Leap_second', 'GPS_week_number_rollover', 'Mariner_1', 'Phobos_1',
    'Software_bug', 'Blue_screen_of_death', 'Kernel_panic', 'Guru_Meditation',
    'Halt_and_Catch_Fire_(computing)', 'Killer_poke', 'Ping_of_death', 'SYN_flood',
    'Smurf_attack', 'Slowloris_(computer_security)', 'Cache_stampede', 'Thundering_herd_problem',
    'Code_Red_(computer_worm)', 'SQL_Slammer', 'Melissa_(computer_virus)', 'MyDoom',
    'Zero-day_(computing)', 'Rootkit', 'Logic_bomb', 'Trojan_horse_(computing)',
  ],
  'AI & Agents': [
    'ELIZA', 'SHRDLU', 'AI_winter', 'Perceptron', 'Backpropagation',
    'Transformer_(deep_learning_architecture)', 'Attention_Is_All_You_Need', 'BERT_(language_model)',
    'GPT-2', 'GPT-3', 'Deep_Blue_(chess_computer)', 'AlphaGo', 'AlphaZero',
    'AlphaFold', 'Reinforcement_learning_from_human_feedback', 'Chinese_room',
    'Turing_test', 'AI_alignment', 'Instrumental_convergence', "Moravec's_paradox",
    'Dead_Internet_theory', 'Model_collapse', 'Mixture_of_experts',
    'Retrieval-augmented_generation', 'Vector_database', 'Model_Context_Protocol',
    'Intelligent_agent', 'Multi-agent_system', 'Symbolic_artificial_intelligence', 'Expert_system',
    'Cyc', 'IBM_Watson', 'AlexNet', 'ImageNet', 'Residual_neural_network',
    'Generative_adversarial_network', 'Variational_autoencoder', 'Diffusion_model',
    'Long_short-term_memory', 'Recurrent_neural_network', 'Convolutional_neural_network',
    'Word2vec', 'GloVe', 'Beam_search', 'Monte_Carlo_tree_search', 'Q-learning',
    'Proximal_policy_optimization', 'Gradient_descent', 'Stochastic_gradient_descent',
    'Vanishing_gradient_problem', 'Overfitting', 'Bias–variance_tradeoff',
    'Curse_of_dimensionality', 'Double_descent', 'Grokking_(machine_learning)',
    'Neural_scaling_law', 'Low-rank_adaptation', 'Knowledge_distillation',
    'Synthetic_data', 'Hallucination_(artificial_intelligence)', 'Prompt_engineering',
    'Prompt_injection', 'Mechanistic_interpretability', 'AI_safety',
    'Technological_singularity', "Roko's_basilisk", 'Uncanny_valley', 'ELIZA_effect',
    'AI_effect', 'Frame_problem', 'Symbol_grounding_problem', 'Knowledge_graph',
    'Bayesian_network', 'Markov_chain', 'Hidden_Markov_model', 'Support_vector_machine',
    'Random_forest', 'XGBoost', 'Federated_learning', 'Self-supervised_learning',
    'Contrastive_learning', 'Stable_Diffusion', 'Whisper_(speech_recognition)',
    'DeepSeek', 'Claude_(language_model)', 'ChatGPT', 'Large_language_model',
    'Foundation_model', 'Machine_translation', 'Optical_character_recognition', 'Computer_vision',
    'Hopfield_network', 'Boltzmann_machine', 'Autoencoder', 'Residual_network',
    'U-Net', 'YOLO_(algorithm)', 'Vision_transformer', 'Text-to-image_model',
    'DALL-E', 'Midjourney', 'Sora_(text-to-video_model)', 'Gemini_(language_model)',
    'Llama_(language_model)', 'Grok_(chatbot)', 'Perplexity_AI', 'Mistral_AI',
    'Shakey_the_robot', 'Boston_Dynamics', 'Atlas_(robot)', 'Waymo',
    'Kismet_(robot)', 'ASIMO', 'Robotic_process_automation', 'Autonomous_car',
    'Convolutional_layer', 'Attention_(machine_learning)', 'Multi-layer_perceptron',
    'K-means_clustering', 'Principal_component_analysis', 'Decision_tree_learning',
    'Naive_Bayes_classifier', 'Gradient_boosting', 'T-distributed_stochastic_neighbor_embedding',
    'UMAP', 'Receiver_operating_characteristic', 'Confusion_matrix', 'F-score',
    'BLEU', 'Perplexity', 'Tokenization_(lexical_analysis)', 'Byte-pair_encoding',
    'Neural_network_(machine_learning)', 'Deep_learning', 'Reinforcement_learning',
    'Artificial_neural_network', 'Activation_function', 'Rectified_linear_unit',
    'Softmax_function', 'Sigmoid_function', 'Cross-entropy', 'Loss_function',
    'Backpropagation_through_time', 'Hebbian_theory', 'Neuroevolution', 'DARPA_Grand_Challenge',
    'Dartmouth_workshop', 'Logic_Theorist', 'General_Problem_Solver', 'Dendral',
    'DeepMind', 'OpenAI', 'Hugging_Face', 'Anthropic', 'xAI_(company)',
  ],
  'Crypto & Web3': [
    'Diffie–Hellman_key_exchange', 'RSA_(cryptosystem)', 'Advanced_Encryption_Standard',
    'SHA-2', 'SHA-3', 'BLAKE_(hash_function)', 'Elliptic-curve_cryptography',
    'Zero-knowledge_proof', 'Non-interactive_zero-knowledge_proof', 'Byzantine_fault',
    "Two_Generals'_Problem", 'Dining_cryptographers_problem', 'Cypherpunk', 'Hashcash',
    'DigiCash', 'Bitcoin', 'Satoshi_Nakamoto', 'Double-spending', 'Merkle_tree',
    'Homomorphic_encryption', 'Post-quantum_cryptography', 'Lattice-based_cryptography',
    "Shor's_algorithm", "Grover's_algorithm", 'Rainbow_table', 'Timing_attack',
    'Side-channel_attack', 'Power_analysis', 'Tempest_(codename)', 'Cold_boot_attack',
    'One-time_pad', 'Enigma_machine', 'Lorenz_cipher', 'ChaCha20-Poly1305',
    'EdDSA', 'Curve25519', 'Public_key_infrastructure', 'Certificate_authority',
    "Let's_Encrypt", 'Pretty_Good_Privacy', 'Signal_Protocol',
    'Double_Ratchet_Algorithm', 'End-to-end_encryption', 'Forward_secrecy',
    'Key_derivation_function', 'Argon2', 'Bcrypt', 'Scrypt', 'PBKDF2',
    'Birthday_attack', 'Collision_resistance', 'Length_extension_attack',
    'Crypto_Wars', 'Dual_EC_DRBG', 'Clipper_chip', 'Illegal_number', 'AACS_encryption_key_controversy',
    'Ethereum', 'Smart_contract', 'Solidity', 'Proof_of_work', 'Proof_of_stake',
    'Lightning_Network', 'InterPlanetary_File_System', 'The_DAO_(organization)',
    'Mt._Gox', 'Stablecoin', 'Vitalik_Buterin', 'Hal_Finney_(computer_scientist)',
    'Nick_Szabo', 'Wei_Dai', 'Adam_Back', 'Whitfield_Diffie', 'Martin_Hellman',
    'Adi_Shamir', 'Ronald_Rivest', 'Leonard_Adleman', 'Shafi_Goldwasser', 'Silvio_Micali',
    'David_Chaum', 'CipherSaber', 'Steganography', 'Quantum_key_distribution',
    'Hardware_security_module', 'Trusted_Platform_Module', 'YubiKey', 'FIDO2_Project',
  ],
  'Web & Protocols': [
    'Internet_protocol_suite', 'Border_Gateway_Protocol', 'Domain_Name_System',
    'IP_over_Avian_Carriers', 'Hyper_Text_Coffee_Pot_Control_Protocol', 'HTTP_404',
    'HTTP_301', 'HTTP/2', 'HTTP/3', 'QUIC', 'Transport_Layer_Security',
    'Content_delivery_network', 'Anycast', 'Autonomous_system_(Internet)',
    'CAPTCHA', 'reCAPTCHA', 'robots.txt', 'Sitemaps', 'RSS', 'WebAssembly',
    'GraphQL', 'gRPC', 'WebSocket', 'WebRTC', 'Server-sent_events',
    'OAuth', 'OpenID_Connect', 'JSON_Web_Token', 'WebAuthn',
    'REST', 'Remote_procedure_call', 'Protocol_Buffers', 'JSON', 'YAML', 'TOML',
    'Markdown', 'Unicode', 'UTF-8', 'ASCII', 'Base64', 'URL', 'Uniform_Resource_Identifier',
    'Wayback_Machine', 'Internet_Archive', 'Tor_(network)', 'Onion_routing', 'I2P',
    'BitTorrent', 'Distributed_hash_table', 'Magnet_URI_scheme', 'IPv4_address_exhaustion',
    'IPv6', 'Network_address_translation', 'Carrier-grade_NAT',
    'Dynamic_Host_Configuration_Protocol', 'Address_Resolution_Protocol', 'Internet_Control_Message_Protocol',
    'Traceroute', 'Ping_(networking_utility)', 'Nmap', 'Wireshark', 'cURL',
    'Secure_Shell', 'Telnet', 'File_Transfer_Protocol', 'Simple_Mail_Transfer_Protocol', 'Internet_Message_Access_Protocol',
    'DomainKeys_Identified_Mail', 'Sender_Policy_Framework', 'DMARC', 'DNS_over_HTTPS', 'Domain_Name_System_Security_Extensions',
    'Root_name_server', 'ICANN', 'Internet_Assigned_Numbers_Authority', 'Internet_Engineering_Task_Force', 'Request_for_Comments',
    'World_Wide_Web_Consortium', 'Tim_Berners-Lee', 'Vint_Cerf', 'Bob_Kahn',
    'Jon_Postel', 'Robustness_principle', 'Mosaic_(web_browser)', 'Netscape_Navigator',
    'HTTP_cookie', 'Cross-Origin_Resource_Sharing', 'Content_Security_Policy', 'HTTP_Strict_Transport_Security',
  ],
  'CS & Algorithms': [
    'P_versus_NP_problem', 'Halting_problem', 'Busy_beaver', 'Church–Turing_thesis',
    'Turing_machine', 'Lambda_calculus', 'Kolmogorov_complexity', "Gödel's_incompleteness_theorems",
    "Dijkstra's_algorithm", 'A*_search_algorithm', 'Bellman–Ford_algorithm',
    'Quicksort', 'Merge_sort', 'Timsort', 'Bogosort', 'Radix_sort',
    'Binary_search', 'Bloom_filter', 'HyperLogLog', 'Count–min_sketch',
    'Skip_list', 'B-tree', 'B+_tree', 'Log-structured_merge-tree', 'Trie',
    'Red–black_tree', 'AVL_tree', 'Fenwick_tree', 'Segment_tree', 'Disjoint-set_data_structure',
    'Suffix_tree', 'Rope_(data_structure)', 'Hash_table', 'Consistent_hashing', 'Rendezvous_hashing',
    'Raft_(algorithm)', 'Paxos_(computer_science)', 'CAP_theorem', 'PACELC_design_principle',
    'FLP_impossibility', 'Vector_clock', 'Lamport_timestamp', 'Conflict-free_replicated_data_type',
    'Operational_transformation', 'MapReduce', 'PageRank', 'Huffman_coding', 'Lempel–Ziv–Welch',
    'Zstandard', 'Brotli', 'Deflate', 'Burrows–Wheeler_transform', 'Reed–Solomon_error_correction',
    'Low-density_parity-check_code', 'Hamming_code', 'Cyclic_redundancy_check',
    'Fourier_transform', 'Fast_Fourier_transform', 'Kalman_filter', 'Proportional–integral–derivative_controller',
    'Simulated_annealing', 'Genetic_algorithm', 'Particle_swarm_optimization', 'Ant_colony_optimization_algorithms',
    'Perlin_noise', 'Simplex_noise', 'Ray_tracing_(graphics)', 'Marching_cubes',
    'Quadtree', 'Octree', 'Bounding_volume_hierarchy', 'K-d_tree',
    'Quine_(computing)', "Conway's_Game_of_Life", "Langton's_ant", 'Rule_110',
    'Cellular_automaton', 'Boids', 'Travelling_salesman_problem', 'Knapsack_problem',
    'Boolean_satisfiability_problem', 'Dining_philosophers_problem',
    'Sleeping_barber_problem', 'Producer–consumer_problem', 'ABA_problem',
    'ACID', 'Eventual_consistency', 'Two-phase_commit_protocol', 'Map_and_reduce',
    'Garbage_collection_(computer_science)', 'Reference_counting', 'Continuation-passing_style', 'Tail_call',
  ],
  'Hardware & History': [
    'Antikythera_mechanism', 'Analytical_engine', 'Difference_engine', 'Ada_Lovelace',
    'ENIAC', 'EDVAC', 'Colossus_computer', 'Z3_(computer)', 'Manchester_Baby',
    'UNIVAC_I', 'IBM_704', 'IBM_System/360', 'PDP-1', 'PDP-11', 'VAX',
    'Apollo_Guidance_Computer', 'Core_rope_memory', 'Magnetic-core_memory', 'Delay-line_memory',
    'Williams_tube', 'Drum_memory', 'Punched_card', 'Punched_tape',
    'Transistor', 'MOSFET', 'Integrated_circuit', 'Microprocessor', 'Intel_4004',
    'Intel_8086', 'MOS_Technology_6502', 'ARM_architecture_family', 'RISC-V',
    "Moore's_law", 'Dennard_scaling', "Rock's_law", "Koomey's_law",
    'ASML_Holding', 'Extreme_ultraviolet_lithography', 'Photolithography', 'FinFET',
    'High_Bandwidth_Memory', 'CUDA', 'Tensor_Processing_Unit', 'Cerebras',
    'Quantum_computing', 'Superconducting_quantum_computing', 'CMOS',
    'PARC_(company)', 'Xerox_Alto', 'The_Mother_of_All_Demos', 'Douglas_Engelbart',
    'Alan_Turing', 'Grace_Hopper', 'John_von_Neumann', 'Claude_Shannon',
    'Donald_Knuth', 'Edsger_W._Dijkstra', 'Dennis_Ritchie', 'Ken_Thompson',
    'Brian_Kernighan', 'Linus_Torvalds', 'Richard_Stallman', 'Margaret_Hamilton_(software_engineer)',
    'Frances_Allen', 'Barbara_Liskov', 'Leslie_Lamport', 'Tony_Hoare',
    'Unix', 'Multics', 'Plan_9_from_Bell_Labs', 'TempleOS', 'Linux_kernel',
    'GNU', 'Berkeley_Software_Distribution', 'Git', 'Docker_(software)', 'Kubernetes',
    'PostgreSQL', 'SQLite', 'Redis', 'Nginx', 'Apache_HTTP_Server', 'LLVM', 'GNU_Compiler_Collection',
    'WebKit', 'V8_(JavaScript_engine)', 'C_(programming_language)', 'Lisp_(programming_language)',
    'Smalltalk', 'Haskell', 'Rust_(programming_language)', 'Python_(programming_language)',
    'Erlang_(programming_language)', 'Prolog', 'Forth_(programming_language)', 'APL_(programming_language)',
    'COBOL', 'Fortran', 'Commodore_64', 'Apple_II', 'NeXT_Computer', 'Connection_Machine',
    'Cray-1', 'Cray-2', 'Fugaku_(supercomputer)', 'Frontier_(supercomputer)', 'Summit_(supercomputer)',
    'Blue_Gene', 'El_Capitan_(supercomputer)', 'Deep_Thought_(chess_computer)',
    'IBM_PC', 'Altair_8800', 'ZX_Spectrum', 'BBC_Micro', 'Amiga', 'Atari_ST',
    'Macintosh_128K', 'Lisa_(computer)', 'Sun_Microsystems', 'Silicon_Graphics',
    'BeOS', 'Solaris_(operating_system)', 'MS-DOS', 'Windows_95', 'CP/M',
    'VMS', 'OS/2', 'Symbian', 'Palm_OS', 'Android_(operating_system)', 'IOS',
    'Zilog_Z80', 'Motorola_68000', 'SPARC', 'MIPS_architecture', 'PowerPC',
    'Intel_Pentium', 'AMD_Ryzen', 'Apple_M1', 'Nvidia_H100', 'GeForce_256',
    '3dfx', 'Sound_Blaster', 'Cathode-ray_tube', 'LCD', 'OLED', 'E_Ink',
    'Floppy_disk', 'Hard_disk_drive', 'Solid-state_drive', 'NVMe', 'USB',
    'Ethernet', 'Wi-Fi', 'Bluetooth', 'HDMI', 'PCI_Express', 'Fiber-optic_communication',
    'Submarine_communications_cable', 'Starlink', 'Voyager_program', 'James_Webb_Space_Telescope',
    'Hubble_Space_Telescope', 'CERN', 'Large_Hadron_Collider', 'World_Wide_Web',
    'Babbage', 'Charles_Babbage', 'Konrad_Zuse', 'Tommy_Flowers', 'Hedy_Lamarr',
    'Radia_Perlman', 'Ivan_Sutherland', 'John_Carmack', 'Bjarne_Stroustrup',
    'Guido_van_Rossum', 'James_Gosling', 'Brendan_Eich', 'Anders_Hejlsberg',
    'Yukihiro_Matsumoto', 'Rob_Pike', 'Larry_Wall', 'Niklaus_Wirth', 'John_McCarthy_(computer_scientist)',
    'Marvin_Minsky', 'Geoffrey_Hinton', 'Yann_LeCun', 'Yoshua_Bengio', 'Fei-Fei_Li',
    'Demis_Hassabis', 'Andrej_Karpathy', 'Ilya_Sutskever', 'Jeff_Dean', 'Sanjay_Ghemawat',
  ],
  'Software & Systems': [
    'TypeScript', 'JavaScript', 'Java_(programming_language)', 'C%2B%2B', 'Go_(programming_language)',
    'Swift_(programming_language)', 'Kotlin_(programming_language)', 'Ruby_(programming_language)',
    'Perl', 'PHP', 'Scala_(programming_language)', 'Elixir_(programming_language)', 'Clojure',
    'Zig_(programming_language)', 'WebAssembly', 'React_(software)', 'Next.js', 'Node.js',
    'Deno_(software)', 'Bun_(software)', 'Django_(web_framework)', 'Ruby_on_Rails',
    'Vim_(text_editor)', 'Emacs', 'Visual_Studio_Code', 'Neovim', 'Tmux',
    'Bash_(Unix_shell)', 'Z_shell', 'GitHub', 'GitLab', 'Terraform_(software)',
    'Ansible_(software)', 'Prometheus_(software)', 'Grafana', 'OpenTelemetry',
    'Apache_Kafka', 'RabbitMQ', 'Memcached', 'Elasticsearch', 'MongoDB', 'Cassandra_(database)',
    'DuckDB', 'ClickHouse', 'Snowflake_Inc.', 'Databricks', 'Apache_Spark', 'Apache_Hadoop',
    'Ray_(software)', 'PyTorch', 'TensorFlow', 'JAX_(software)', 'Hugging_Face',
    'ONNX', 'Ollama', 'VLLM', 'LangChain', 'Llama_(language_model)',
    'Mistral_AI', 'OpenAI', 'Anthropic', 'Google_DeepMind', 'NVIDIA', 'ASML', 'TSMC',
    'Blender_(software)', 'FFmpeg', 'ImageMagick', 'OpenCV', 'SQL', 'NoSQL',
    'Doom_(1993_video_game)', 'Quake_(video_game)', 'Unreal_Engine', 'Unity_(game_engine)',
    'Godot_(game_engine)', 'Minecraft', 'Tetris', 'Spacewar!', 'Pong',
    'Wikipedia', 'Mozilla_Firefox', 'Google_Chrome', 'Safari_(web_browser)', 'Brave_(web_browser)',
    'Electron_(software_framework)', 'Tauri_(software_framework)', 'Flutter_(software)',
    'Homebrew_(package_manager)', 'Npm', 'Cargo_(package_manager)', 'Pip_(package_manager)',
    'GNU_Make', 'CMake', 'NixOS', 'Arch_Linux', 'Debian', 'Ubuntu', 'Fedora_Linux',
    'Raspberry_Pi', 'Arduino', 'ESP32', 'RISC_architecture', 'Von_Neumann_architecture',
    'Harvard_architecture', 'POSIX', 'ELF_(file_format)', 'Portable_Executable', 'PDF',
    'JPEG', 'PNG', 'WebP', 'AV1', 'MP3', 'SVG', 'GIF', 'ZIP_(file_format)', 'Tar_(computing)',
  ],
  'Laws & Curiosities': [
    "Conway's_law", "Brooks's_law", "Metcalfe's_law", "Reed's_law",
    "Amdahl's_law", "Gustafson's_law", "Little's_law",
    "Hofstadter's_law", "Zawinski's_law", "Wirth's_law",
    'Law_of_leaky_abstractions', 'Law_of_triviality', '90–90_rule',
    "Greenspun's_tenth_rule", 'Rubber_duck_debugging', 'Yak_shaving', 'Cargo_cult_programming',
    'Technical_debt', 'Software_rot', 'Second-system_effect', 'The_Cathedral_and_the_Bazaar',
    'Worse_is_better', 'No_Silver_Bullet', 'Reflections_on_Trusting_Trust',
    'Esoteric_programming_language', 'Brainfuck', 'Malbolge', 'Whitespace_(programming_language)',
    'Piet_(programming_language)', 'LOLCODE', 'INTERCAL', 'Befunge',
    'International_Obfuscated_C_Code_Contest', 'Underhanded_C_Contest',
    'Utah_teapot', 'Stanford_bunny', 'Lenna', 'Cornell_box',
    'Trojan_Room_coffee_pot', '"Hello,_World!"_program', 'Foobar', 'Metasyntactic_variable',
    'Magic_number_(programming)', 'Unix_time', 'Epoch_(computing)', 'ISO_8601', 'xkcd',
    'Easter_egg_(computing)', 'Konami_Code', 'Screen_of_death', 'Spinning_pinwheel',
    'Throbber', 'Progress_bar', 'Skeuomorph', "Fitts's_law", "Hick's_law",
    'Dark_pattern', 'Enshittification', 'Bit_rot', 'Link_rot',
    'Spaghetti_code', 'Tarpit_(networking)', 'Turing_tarpit', 'Bikeshedding',
    'NIH_syndrome', 'Premature_optimization', 'Feature_creep', 'Bloatware',
    'Vaporware', 'Abandonware', 'Shovelware', 'Nagware', 'Shareware', 'Freeware',
    '2021_Facebook_outage', 'Continuous_integration', 'Feature_toggle', 'Microservices',
    'Serverless_computing', 'Deadbeef', 'HTTP_418',
  ],
};

function trimToViewportCopy(raw: string, maxChars = 340): string {
  const clean = raw
    // Strip empty or IPA-artifact parentheses left by Wikipedia plain-text extraction (preserve Fast InvSqrt())
    .replace(/(?<=\s|^)\(\s*[,;\s]*\)/g, '')
    .replace(/\(\s*[,;]\s*/g, '(')
    .replace(/\s+([.,;!?])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
  if (clean.length <= maxChars) return clean;
  const slice = clean.slice(0, maxChars);
  const lastSentenceEnd = Math.max(
    slice.lastIndexOf('. '),
    slice.lastIndexOf('! '),
    slice.lastIndexOf('? '),
  );
  if (lastSentenceEnd >= 120) return slice.slice(0, lastSentenceEnd + 1).trim();
  const lastPeriod = slice.lastIndexOf('.');
  if (lastPeriod >= 140) return slice.slice(0, lastPeriod + 1).trim();

  // First sentence exceeds maxChars: extend forward to finish the sentence cleanly instead of cutting mid-sentence
  const rest = clean.slice(maxChars, 560);
  const nextEndMatches = [rest.indexOf('. '), rest.indexOf('! '), rest.indexOf('? ')]
    .filter((idx) => idx !== -1);
  if (nextEndMatches.length > 0) {
    const endIdx = maxChars + Math.min(...nextEndMatches) + 1;
    return clean.slice(0, endIdx).trim();
  }
  const restPeriod = rest.indexOf('.');
  if (restPeriod !== -1) {
    return clean.slice(0, maxChars + restPeriod + 1).trim();
  }
  return clean.length <= 560 ? clean : clean.slice(0, 560).trim() + '.';
}

interface MwPage {
  pageid?: number;
  missing?: string;
  title: string;
  extract?: string;
  fullurl?: string;
  canonicalurl?: string;
  thumbnail?: { source: string; width: number; height: number };
  pageprops?: Record<string, string>;
}

async function fetchBatch(titles: string[]): Promise<Record<string, MwPage>> {
  const params = new URLSearchParams({
    action: 'query',
    prop: 'extracts|pageimages|info|pageprops',
    inprop: 'url',
    exintro: '1',
    explaintext: '1',
    pithumbsize: '640',
    piprop: 'thumbnail',
    redirects: '1',
    format: 'json',
    titles: titles.join('|'),
  });
  const res = await fetch(`https://en.wikipedia.org/w/api.php?${params.toString()}`, {
    headers: { 'User-Agent': 'VedaBlinkBot/1.0 (https://veda.ng/blink; educational-tech-reader)' },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  const pages: Record<string, MwPage> = json?.query?.pages || {};
  const redirects: { from: string; to: string }[] = json?.query?.redirects || [];
  const normalized: { from: string; to: string }[] = json?.query?.normalized || [];

  const normMap = new Map<string, string>();
  for (const n of normalized) normMap.set(n.from, n.to);
  const redirMap = new Map<string, string>();
  for (const r of redirects) redirMap.set(r.from, r.to);

  const byPageTitle = new Map<string, MwPage>();
  for (const p of Object.values(pages)) {
    if (p.missing === undefined && p.title) byPageTitle.set(p.title, p);
  }

  const out: Record<string, MwPage> = {};
  for (const orig of titles) {
    const t1 = normMap.get(orig) || orig.replace(/_/g, ' ');
    const t2 = redirMap.get(t1) || t1;
    const found = byPageTitle.get(t2) || byPageTitle.get(t1);
    if (found) out[orig] = found;
  }
  return out;
}

async function main() {
  const topicBySlug = new Map<string, string>();
  const uniqueSlugs: string[] = [];
  const seen = new Set<string>();

  for (const [topic, list] of Object.entries(CANDIDATES)) {
    for (const rawSlug of list) {
      const slug = rawSlug.replace(/_/g, ' ');
      const key = slug.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      topicBySlug.set(slug, topic);
      uniqueSlugs.push(slug);
    }
  }

  console.log(`Unique candidate titles: ${uniqueSlugs.length}`);
  const collected: BlinkWikiEntry[] = [];

  for (let i = 0; i < uniqueSlugs.length; i += 20) {
    const batch = uniqueSlugs.slice(i, i + 20);
    const resolved = await fetchBatch(batch);
    for (const orig of batch) {
      const page = resolved[orig];
      if (!page || !page.extract) continue;
      if (page.pageprops?.disambiguation !== undefined) continue;
      if (/may refer to:/i.test(page.extract) || page.extract.length < 70) continue;

      collected.push({
        id: `wiki:${page.title}`,
        title: page.title,
        extract: trimToViewportCopy(page.extract, 340),
        thumbnail: page.thumbnail?.source || null,
        thumbWidth: page.thumbnail?.width,
        thumbHeight: page.thumbnail?.height,
        url: page.fullurl || `https://en.wikipedia.org/wiki/${encodeURIComponent(page.title.replace(/ /g, '_'))}`,
        topic: topicBySlug.get(orig) || 'Tech',
      });
    }
    if ((i + 20) % 100 === 0 || i + 20 >= uniqueSlugs.length) {
      console.log(`Processed ${Math.min(i + 20, uniqueSlugs.length)}/${uniqueSlugs.length} -> collected=${collected.length}`);
    }
    await new Promise((r) => setTimeout(r, 150));
  }

  const deduped = new Map<string, BlinkWikiEntry>();
  for (const entry of collected) {
    if (!deduped.has(entry.title)) deduped.set(entry.title, entry);
  }
  const all = [...deduped.values()];
  // Balance topics while ensuring 100% of 500 entries have real images
  const poolWithImg = all.filter((e) => Boolean(e.thumbnail));
  console.log(`Unique valid Wikipedia pages: ${all.length} (with image: ${poolWithImg.length})`);

  // Cap Hardware & History at 120 so AI & Agents / Bugs / CS / Protocols get full representation
  const aiFirst = poolWithImg.filter((e) => e.topic === 'AI & Agents');
  const others = poolWithImg.filter((e) => e.topic !== 'AI & Agents');
  let hwCount = 0;
  const balancedOthers = others.filter((e) => {
    if (e.topic === 'Hardware & History') {
      hwCount += 1;
      return hwCount <= 141;
    }
    return true;
  });

  const finalPool = [...aiFirst, ...balancedOthers].slice(0, 500);

  const outDir = path.join(process.cwd(), 'public', 'data', 'blink');
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, 'tech-pages.json');
  fs.writeFileSync(outPath, JSON.stringify(finalPool));

  const sizeKb = (fs.statSync(outPath).size / 1024).toFixed(1);
  console.log(`Saved ${finalPool.length} pages to ${outPath} (${sizeKb} KB)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
