#!/usr/bin/env python3
"""Remove off-topic records from AI and Web3 report library JSON corpora."""

from __future__ import annotations

import json
import os
import re
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"

# --- Web3 ---

W3_STRONG = re.compile(
    r"""
    (?ix)
    blockchains? | bitcoins? | \bsatoshi\b | \bnakamoto\b |
    ethereum | solidity | \bevm\b | erc-?\d+ |
    cryptocurrenc\w* | crypto-?currenc\w* | crypto-?assets? | crypto\s+assets? |
    decentralized\s+finance | de[\s-]?fi\s+(?:protocol|ecosystem|market|summer|yield|lending|sector|token|liquidity|assets?) |
    (?<![a-z])defi(?![a-z])(?!\s*(?:ned|nit|cien|ning|cit))(?:\s|$|[,.]) |
    \bnfts?\b | non-fungible | \bweb\s*3\b |
    smart\W{0,3}\s*contracts? | stablecoins? |
    hyperledger | \bipfs\b | filecoin | uniswap | \bdydx\b | maker\s*dao |
    \baave\s+(?:protocol|v\d|whitepaper|lending) |
    solana | polkadot | cardano | \btezos\b | algorand | hedera | aptos | \bsui\b |
    on-?chain | off-?chain | mainnet | testnet | rollups? | layer[\W]{0,3}2 |
    zero[\W]{0,3}knowledge | \bzk[\W]{0,3}s(?:n|t)arks?\b | \bzksnarks?\b |
    tokenomics | tokeni[sz]\w* | \bdapps?\b | depin\b | restaking | eigenlayer | chainlink |
    proof[\W]{0,3}of[\W]{0,3}(?:work|stake|authority|activity|history|space|burn|elapsed|chance|probability) |
    \bdpos\b | distributed\s+ledger | digital\s+currenc\w* | digital\s+assets? |
    central\s+bank\s+digital | \bcbdc\b | binance | coinbase |
    cross-?chain | sidechains? | lightning\s+network? |
    \bstaking\b | \bmempool\b | \bmerkle\b | gas\s+fees? |
    altcoins? | memecoins? | seed\s+phrase | front-?running | \bmev\b | reentrancy |
    \bamm\b | \bdex\b | initial\s+coin | coin\s+offering |
    byzantine | \bdaos?\b | \bwallets?\b |
    decentrali[sz]ed\s+autonomous | decentrali[sz]ed\s+finance |
    decentrali[sz]ed\s+exchange |
    crypto\W{0,24}(?:market|industry|ecosystem|regulation|custody|economy|outlook|
      theses|report|geograph|token|asset|protocol|adoption|payment|airdrop|custody) |
    (?:market|industry|ecosystem|regulation|custody|economy|outlook|theses|report|
      geograph|state)\W{0,24}crypto |
    illicit\s+crypto | crypto\s+theses | geography\s+of\s+crypto |
    \boracles?\b | cosmos | avalanche | polygon | arbitrum | optimism | starknet | zksync |
    consensus\s+(?:mechanism|protocol|algorithm|instability) |
    mining\s+pool | \bhalving\b | frontrun | sandwich\s+attack |
    medi[ck]rec | xrp | ripple\s+ledger | tendermint | blockstack |
    monero | cryptonote | zcash | litecoin | dogecoin |
    decentrali[sz]ed\s+identit | self-sovereign | verifiable\s+credential |
    decentralized\s+identifier | \bdid\b | sybil-resist |
    settling\s+payments\s+fast | path-based\s+transaction |
    anonymous\s+credential | counter-collusion\s+contract |
    liquidity\s+pools? | soulbound | security\s+token | governance\s+token |
    token\s+econom | cryptoeconom | sleepminting | non\s+fungible
    """,
    re.VERBOSE | re.IGNORECASE,
)

W3_WEAK_KEEP = re.compile(
    r"""(?ix)
    state\s+of\s+crypto | geography\s+of\s+crypto |
    crypto\s+(?:market|industry|regulation|theses|report|custody|ecosystem|outlook|
      economy|price|trade|investment|asset|winter|anarchy) |
    illicit\s+crypto | annual\s+crypto | crypto-ransomware | ransomware |
    commodity\s+to\s+fiat | pirate\s+utopias | cyberstates |
    liquidity\s+pool | security\s+token | soulbound | token\s+econom | cryptoeconom |
    sleepminting | non\s+fungible | token\s+offering | governance\s+token |
    decentralized\s+identity | anonymous\s+credential | self-sovereign |
    verifiable\s+credential | \bstos?\b
    """,
)

W3_WEAK_SIGNAL = re.compile(
    r"(?i)\bcrypto\b|cryptocurrenc|decentrali[sz]ed|smart\s|token|ledger|consensus|wallet|dao\b",
)

W3_MEDICAL = re.compile(
    r"""
    (?ix)
    \bpatients?\b | \bclinical\b | clinical\s+trial | \bdiagnos\w* | \bdiseases?\b | \bcancers?\b | \btumou?rs?\b |
    \bsurger(?:y|ical)\b | \bdiabetes\b | \bvaccin\w* | ulcerative | pancreatitis |
    probiotics? | prebiotics? | anaemia | anemia | \bbleeding\b | \bhiv\b | sarcopenia |
    \bpregnan\w* | leukaemia | leukemia | angioedema | iron\s+deficiency |
    consensus\s+(?:statement|document|definitions) | delphi |
    carcinoma | \bsepsis\b | hypertension | alzheimer | dementia | \bstrokes?\b |
    psoriasis | arthritis | \basthma\b | \bcopd\b | hepatitis | cirrhosis | dialysis |
    \bantibiotic\b | \bbiopsy\b | chemotherapy | radiotherapy | \bplacebo\b |
    myocardial | cardiology | \bICU\b | obstetric | lymphoma | melanoma | colorectal |
    pulmonary\s+embolism | barrett'?s | infertility |
    lymphoblastic | neonatal | haematolog | hematolog | antibody\s+deficiency |
    psychogeriatric | respiratory\s+distress | lung\s+cancer | esophagus |
    vitamin\s+d\s+deficiency | monoclonal\s+antibod | fused\s+cells\s+secreting |
    alzheimer'?s\s+disease | myocardial\s+infarction | diabetic\s+neuropath |
    cellular\s+senescence | extracellular\s+vesicles | plant\s+biostimulants |
    continuous\s+cultures\s+of\s+fused | atlanta\s+classification |
    \boncology\b | \bneurology\b | \bcardiology\b | \bisapp\b |
    \bhealthcare\b | \bhospital\b | \bmedical\b | \bbiomedical\b | electronic\s+health |
    \be-?health\b | health\s+record | \behr\b | resuscitation | cardiac\s+arrest |
    hypercholesterol | antitrypsin | liver\s+disease | desmoid | nirogacestat |
    thromboembol | thrombosis | perioperative | endocrine\s+society | iron\s+deficiency |
    heart\s+failure | anticoagul | defibrillator\s+implant |
    decentralized\s+clinical\s+trial(?!.*(?:blockchain|ledger|smart\s+contract|ethereum|bitcoin|\bipfs\b)) |
    decentralized\s+diagnos | metaverse.{0,80}(?:surgery|patient|clinical|cancer)
    """,
    re.VERBOSE | re.IGNORECASE,
)

W3_CRYPTOGRAPHY_ONLY = re.compile(
    r"(?i)advances\s+in\s+cryptology|proceedings\s+of\s+crypto\b",
)

W3_NON_ASSET_CRYPTO = re.compile(
    r"""(?ix)
    quantum\s+cryptography |
    identity-based\s+cryptosystems |
    public-key\s+cryptosystems |
    completeness\s+theorems\s+for\s+non-cryptographic |
    cryptographic\s+protocol\s+design(?!.*(?:blockchain|ledger|bitcoin|ethereum|token|defi)) |
    \bcryptology\b(?!.*(?:blockchain|bitcoin|ethereum|ledger|token|defi|web3))
    """,
)

W3_AAVE_DIALECT = re.compile(
    r"""(?ix)
    \bAAVE\b.{0,100}(?:speech|copula|english|dialect|vernacular|linguistic|creole|african) |
    (?:speech|copula|dialect|vernacular|linguistic|creole|african).{0,80}\bAAVE\b
    """,
)

W3_BULLOUS_CBDC = re.compile(r"(?i)bullous|chronic\s+bullous\s+disease")

W3_TOKEN_BUCKET = re.compile(r"(?i)token\s+bucket")

W3_RPL_ICMP = re.compile(r"(?i)\bRPL\b.*\bICMP\b|\bICMP\b.*\bDAO\b")

W3_POLYMER_CHAIN = re.compile(r"(?i)conjugated\s+polymer|chain\s+orientation")

W3_PARACHUTE_AIRDROP = re.compile(
    r"""(?ix)
    (?:parafoil|cargo\s+airdrop|precision\s+airdrop|guided\s+airdrop|heavy\s+cargo\s+airdrop|
      flapping-wing|helicopter.*airdrop|parafoils?) |
    airdrop.{0,40}(?:aircraft|helicopter|parafoil|cargo|guidance|control|robot|missile) |
    (?:aircraft|helicopter|transport).{0,40}airdrop
    """,
)

W3_FEDERATED_OR_GRID = re.compile(
    r"(?i)federated\s+learning|microgrids?|smart\s+grids?|energy\s+trading|power\s+grids?|wind\s+turbines?",
)

W3_GENERIC_DECENTRALIZED = re.compile(
    r"""(?ix)
    decentrali[sz]ed |
    autonomous\s+decentralized\s+systems? |
    decentralized\s+(?:erasure|proximal|computation|offloading|recommendation|trust|broadcasting|replica|investment|
      coordination|anonymous|storage|control|optimization|slam|intersection|edge|vanet)
    """,
)

W3_MULTICAST = re.compile(r"(?i)application-level\s+multicast")

W3_PARTICLE_SWARM = re.compile(r"(?i)particle\s+swarm|multiparafoil")

# Historical scrape matched `defi` inside definition / deficient / deficiency.
W3_DEFI_SUBSTRING_TRAP = re.compile(
    r"(?i)deficien\w*|defining|definitions?|definitional",
)

W3_DEFI_MEDICAL_TRAP = re.compile(
    r"""
    (?ix)
    defi\s+ned | defi[\s‐\-]?(?:alpha|2005) |
    (?<![a-z])defi(?![a-z])\s+(?:trial|cohort|study) |
    the\s+defi[\s‐\-]?alpha\s+cohort |
    ncep[\s-]?atp | hypercholesterol |
    defi\s+20\d{2}\s+trial
    """,
    re.VERBOSE,
)

W3_DAPP_CHEMISTRY = re.compile(
    r"(?i)Fe\(|mononuclear compound|spin crossover|\[\s*Fe|ligand of \[Fe",
)

W3_LAB_MICE = re.compile(r"(?i)\bmice\b|\bmurine\b|knockout\s+mice|-deficient\s+mice")

W3_MED_GUIDELINES = re.compile(
    r"(?i)guidelines?.{0,40}(?:clinical|nutrition|resuscitation|ESPEN|cardiac)|"
    r"(?:clinical|nutrition|resuscitation)\s+guidelines?",
)

W3_CLASSICAL_CRYPTO = re.compile(
    r"(?i)foundations\s+of\s+cryptography|"
    r"use\s+of\s+elliptic\s+curves\s+in\s+cryptography|"
    r"random\s+and\s+pseudorandom\s+number\s+generators|"
    r"multiparty\s+cryptographic|atomic\s+proxy\s+cryptography|"
    r"calculus\s+for\s+cryptographic|pairing-based\s+cryptosystems?",
)

W3_DAPP_PERSONALITY = re.compile(
    r"(?i)DAPP[\s-]*(?:BQ|SF)|dimensional\s+assessment\s+of\s+personality|personality\s+patholog",
)

W3_DAPP_MEDICAL_ML = re.compile(
    r"""(?i)
    \bdapp\b.{0,80}(?:feature|brain|tumou?r|tumor|mri|segmentation|classification|extraction) |
    (?:brain|tumou?r|tumor|mri).{0,80}\bdapp\b
    """,
)

W3_METAVERSE_OFFCHAIN = re.compile(
    r"(?i)metaverse.{0,120}(?:health|healthcare|medical|patient|clinical|cancer|surgery|oncology|nursing|telemedicine)|"
    r"(?:health|healthcare|medical|patient|clinical|cancer|surgery|oncology|nursing|telemedicine).{0,120}metaverse",
)

W3_BLOCKCHAIN_HEALTH_KEEP = re.compile(
    r"""
    (?ix)
    medi[ck]rec | healthchain |
    (?:blockchain|distributed\s+ledger|smart\s+contract|hyperledger|\bipfs\b|interplanetary|
      on-?chain|ethereum|bitcoin|solidity).{0,140}
      (?:health|ehr|electronic\s+health|patient|medical|clinical|hospital|telemedicine|nursing) |
    (?:health|ehr|electronic\s+health|patient\s+record|medical\s+record|clinical|hospital).{0,140}
      (?:blockchain|distributed\s+ledger|smart\s+contract|hyperledger|\bipfs\b|interplanetary|
        on-?chain|soulbound|non-fungible|zero-knowledge|merkle|gas-efficient) |
    non-fungible\s+tokens?.{0,100}(?:patient|consent|health|clinical|medical) |
    (?:patient|health|clinical|medical).{0,100}non-fungible\s+tokens? |
    soulbound.{0,80}(?:ehr|health|patient|clinical|token\s+framework) |
    (?:decentralized|self-sovereign).{0,50}(?:identifier|identity|\bdid\b).{0,100}
      (?:medical|health|patient|rare\s+disease|e-?health|clinical) |
    zero-knowledge.{0,100}clinical.{0,80}(?:merkle|sparse|research) |
    recoverable\s+rare\s+disease.{0,80}(?:ipfs|interplanetary|identifier)
    """,
    re.VERBOSE,
)

W3_PHYSICS_DEPINNING = re.compile(r"(?i)depinning|charge\s+density\s+wave")

W3_SDN_WITHOUT_CHAIN = re.compile(r"(?i)software[\s-]defined\s+network")

W3_CHAIN_SURFACE = re.compile(
    r"""
    (?ix)
    blockchain | bitcoin | ethereum | cryptocurrenc | crypto-?currenc | smart\W{0,3}contract |
    stablecoin | hyperledger | \bipfs\b | interplanetary\s+file | distributed\s+ledger |
    \bnfts?\b | non-fungible | \bweb\s*3\b | (?<![a-z])defi(?![a-z]) | on-?chain |
    \bcbdc\b | central\s+bank\s+digital | soulbound | tokeni[sz] | \bmerkle\b |
    decentralized\s+identif | self-sovereign\s+ident | verifiable\s+credential |
    (?<![a-z])did(?![a-z]) | zero-knowledge | \bzk\b | solidity | \bevm\b |
    medi[ck]rec | healthchain | gas-efficient.{0,40}(?:token|soulbound)
    """,
    re.VERBOSE,
)

W3_OFF_DOMAIN_WEAK = re.compile(
    r"""(?ix)
    protein.protein | cardioverter | implantable |
    software-defined\s+network |
    metal-organic\s+framework | metal–organic\s+framework |
    budget\s+deficits? | deficit\s+irrigation |
    cryptanalysis\s+of\s+block |
    signal\s+transduction |
    lancet\s+countdown |
    ricardian\s+approach\s+to\s+budget |
    vapor\s+pressure\s+deficit |
    soil\s+moisture\s+deficit | evapotranspiration\s+deficit |
    semidefinite\s+program |
    poly\(3-hexylthiophene\) |
    organic\s+π-conjugated | interchain\s+interactions\s+in\s+organic |
    saccharum\s+spontaneum | sugarcane\s+saccharum |
    increased\s+atmospheric\s+vapor
    """,
)

W3_CRYPTO_THEORY = re.compile(r"(?i)cryptograph|cryptosystem|cryptograph")

W3_CRYPTO_AIRDROP_KEEP = re.compile(
    r"(?i)crypto(?:currency|token)?\s+airdrop|airdrop\s+(?:crypto|token)|token\s+airdrop|why\s+airdrop\s+cryptocurrency",
)


def record_blob(record: dict) -> str:
    return f"{record.get('title', '')} {record.get('source', '')} {record.get('url', '')}"


def web3_has_strong_signal(text: str) -> bool:
    return bool(W3_STRONG.search(text))


def web3_has_real_chain_signal(text: str) -> bool:
    if W3_CHAIN_SURFACE.search(text):
        return True
    return bool(W3_BLOCKCHAIN_HEALTH_KEEP.search(text))


def web3_medical_without_chain(text: str) -> bool:
    if not W3_MEDICAL.search(text):
        return False
    if W3_BLOCKCHAIN_HEALTH_KEEP.search(text):
        return False
    if web3_has_real_chain_signal(text):
        return False
    return True


def web3_defi_medical_false_positive(text: str) -> bool:
    if W3_DEFI_MEDICAL_TRAP.search(text):
        return True
    if not re.search(r"(?i)(?<![a-z])defi(?![a-z])", text):
        return False
    if not W3_MEDICAL.search(text):
        return False
    if re.search(
        r"(?i)decentrali[sz]ed\s+finance|"
        r"\bdefi\s+(?:protocol|ecosystem|market|summer|yield|lending|sector|liquidity|assets?)|"
        r"crypto.{0,40}\bdefi\b|\bdefi\b.{0,40}(?:crypto|ethereum|blockchain|token|nft)",
        text,
    ):
        return False
    return True


def web3_is_false_positive_text(text: str) -> bool:
    if not text or not text.strip():
        return True
    if W3_DAPP_PERSONALITY.search(text):
        return True
    if W3_DAPP_MEDICAL_ML.search(text):
        return True
    if W3_DAPP_CHEMISTRY.search(text):
        return True
    if W3_METAVERSE_OFFCHAIN.search(text) and not web3_has_real_chain_signal(text):
        return True
    if web3_defi_medical_false_positive(text):
        return True
    if web3_medical_without_chain(text):
        return True
    if W3_PHYSICS_DEPINNING.search(text) and not W3_CHAIN_SURFACE.search(text):
        return True
    if W3_SDN_WITHOUT_CHAIN.search(text) and not W3_CHAIN_SURFACE.search(text):
        return True
    if W3_BULLOUS_CBDC.search(text) and not re.search(
        r"(?i)central\s+bank|digital\s+currenc|blockchain", text
    ):
        return True
    if W3_AAVE_DIALECT.search(text):
        return True
    if W3_TOKEN_BUCKET.search(text) and not re.search(
        r"(?i)proof\s+of\s+work|blockchain|bitcoin", text
    ):
        return True
    if W3_RPL_ICMP.search(text):
        return True
    if W3_POLYMER_CHAIN.search(text):
        return True
    if W3_MULTICAST.search(text):
        return True
    if W3_PARTICLE_SWARM.search(text):
        return True
    if web3_has_strong_signal(text):
        return False
    if W3_CRYPTO_AIRDROP_KEEP.search(text):
        return False
    if W3_PARACHUTE_AIRDROP.search(text):
        return True
    if W3_MEDICAL.search(text):
        if web3_has_real_chain_signal(text) or W3_BLOCKCHAIN_HEALTH_KEEP.search(text):
            return False
        return True
    if W3_DEFI_SUBSTRING_TRAP.search(text):
        return True
    if W3_LAB_MICE.search(text):
        return True
    if W3_MED_GUIDELINES.search(text):
        return True
    if W3_CLASSICAL_CRYPTO.search(text):
        return True
    if W3_OFF_DOMAIN_WEAK.search(text):
        return True
    if W3_CRYPTO_THEORY.search(text) and not re.search(
        r"(?i)blockchain|bitcoin|ethereum|ledger|monero|zcash|token|defi|web3|nft|"
        r"smart\s*contract|distributed\s+ledger|cryptocurrenc|crypto-?asset|"
        r"zero-knowledge|zk-snark|ransomware|illicit\s+bitcoin",
        text,
    ):
        return True
    if AI_KEEP.search(text) and not re.search(
        r"(?i)blockchain|bitcoin|ethereum|cryptocurrenc|crypto-?asset|\bweb3\b|\bdefi\b",
        text,
    ):
        return True
    if W3_CRYPTOGRAPHY_ONLY.search(text):
        return True
    if W3_NON_ASSET_CRYPTO.search(text):
        return True
    if W3_FEDERATED_OR_GRID.search(text):
        return True
    if W3_GENERIC_DECENTRALIZED.search(text) and W3_WEAK_SIGNAL.search(text):
        return True
    if re.search(r"(?i)decentrali[sz]ed\s+information\s+processing", text):
        return True
    if W3_WEAK_KEEP.search(text):
        return False
    return True


def web3_is_false_positive(record: dict) -> bool:
    return web3_is_false_positive_text(record_blob(record))


# --- AI ---

AI_KEEP = re.compile(
    r"""
    (?ix)
    \bAI\b | artificial\s+intelligence | machine\s+learning | \bML\b | mlops | llmops |
    deep\s+learning | neural | language\s+model | \bllms?\b | \bnlp\b | natural\s+language |
    emnlp | acl\b | computational\s+linguistics | computer\s+vision | reinforcement | transformers? |
    \bgpts?\b | chatgpt | (?<![a-z])bert\b | roberta | \balbert\b | diffusion | generative |
    random\s+forest | decision\s+tree | support\s+vector | convolution | recurrent |
    autoencoder | imagenet | \byolo\b | fine-?tun | agentic | foundation\s+model | pre-?trained |
    knowledge\s+graph | federated | sentiment | named\s+entity | machine\s+translation |
    object\s+detection | segment | classif | cluster | regression | \bdetection\b |
    forecast | predict | embed | multimodal | attention | robot | autonomous | self-?driving |
    chatbot | benchmark | dataset | \bintelligence\b | cognitive | \bmining\b | recognition |
    supervised | heuristic | bayesian | markov | latent | encoder | decoder |
    (?<![a-z])gans?\b | adversarial | \bprompt\b | reasoning | retrieval | ontology |
    question\s+answering | openai | deepmind | anthropic | deepseek |
    qwen | gemma | llama | mistral | claude | gemini | copilot | midjourney | resnet | u-?net |
    pytorch | tensorflow | keras | scikit | \blearning\b | training |
    \bagents?\b | expert\s+system | fuzzy | quantiz | dexterous | manipulation | mamba |
    tabpfn | minicpm | co-scientist | kv\s+cache | few-shot | zero-shot | distill |
    gradient | boost | \bpolicy\b | reward | optimiz | optimis | \bocr\b | stylegan |
    \bclip\b | humanoid | \bvision\b | \bimage\b | speech | audio | video | transformer |
    msa\s+transformer | phylogen.*(?:learning|transformer|machine|deep|language\s+model|LLM)
    """,
    re.VERBOSE | re.IGNORECASE,
)

AI_PHYLO_ML = re.compile(
    r"(?i)machine\s+learning|deep\s+learning|neural|transformer|language\s+model|\bLLMs?\b|\bAI\b",
)

AI_MEDICAL_NO_ML = re.compile(
    r"""
    (?ix)
    \bpatients?\b | clinical\s+trial | \bdiseases?\b | \bcancers?\b | \btumou?rs?\b |
    \bsepsis\b | pancreatitis | probiotics? | prebiotics? | sarcopenia |
    consensus\s+(?:statement|document) | ESPEN\s+guideline |
    (?:clinical|practice)\s+guidelines?
    """,
    re.VERBOSE,
)

AI_ML_CORE = re.compile(
    r"""
    (?ix)
    machine\s+learning | deep\s+learning | neural | \bnlp\b | natural\s+language |
    transformers? | \bllms?\b | large\s+language | \bgpts?\b | chatgpt |
    (?<![a-z])bert\b | artificial\s+intelligence | \bAI\b |
    computer\s+vision | convolutional | \bcnn\b | segmentation | classification\s+model |
    random\s+forest | reinforcement\s+learning | federated\s+learning |
    few-shot | meta-learning | sentiment\s+analysis | speech\s+recognition |
    object\s+detection | generative\s+ai | diffusion | u-?net | transfer\s+learning
    """,
    re.VERBOSE,
)

AI_FP = re.compile(
    r"""
    (?ix)
    macarthur | pattern\s+and\s+scale\s+in\s+ecology | einstein\s+telescope |
    dark\s+energy\s+survey | gravitational\s+wave | \bLIGO\b | \bKAGRA\b | \bGWTC\b |
    surviving\s+sepsis | septic\s+shock |
    (?:aha|acc|accp|chest|scai).{0,40}pulmonary\s+embolism |
    ovarian-menstrual | ovarian\s*[- ]\s*menstrual |
    vesicle.s\s+role\s+in\s+the\s+evolution | neuroinfomation |
    medicaid | chip\s+enroll | hail\s+insurance | heating\s+plant | \(born\b |
    spherical[\s-]tokamak | physics\s+de-risking\s+register |
    individual\s+alpha\s+frequency\s+of\s+eeg
    """,
    re.VERBOSE | re.IGNORECASE,
)

NAME_BERT = re.compile(
    r"^(robert|roberts|herbert|gilbert|alberta|bertrand|roberto|berth|bertha)$"
)


def ai_is_false_positive_text(text: str) -> bool:
    if not text or not text.strip():
        return True
    if re.search(r"(?i)phylogen", text):
        if AI_PHYLO_ML.search(text):
            return False
        if re.search(r"(?i)IQ-TREE", text):
            return True
        if re.search(r"(?i)GPT:.*phylogenetic", text):
            return True
        if re.search(r"(?i)phylogenetic.*(?:methods?|software)", text) and not AI_KEEP.search(text):
            return True
    if AI_KEEP.search(text):
        return False
    if AI_MEDICAL_NO_ML.search(text) and not AI_ML_CORE.search(text):
        return True
    if AI_FP.search(text):
        return True
    words = re.findall(r"[a-z0-9]+", text.lower())
    bertish = [w for w in words if "bert" in w]
    if bertish and all(NAME_BERT.match(w) for w in bertish):
        return True
    return False


def ai_is_false_positive(record: dict) -> bool:
    return ai_is_false_positive_text(record_blob(record))


def normalize_title(title: str) -> str:
    t = (title or "").lower()
    t = re.sub(r"<[^>]+>", " ", t)
    t = re.sub(r"[^a-z0-9]+", " ", t)
    return re.sub(r"\s+", " ", t).strip()


def near_duplicate(existing_norms: set[str], buckets: dict[str, list[str]], n: str) -> bool:
    if n in existing_norms:
        return True
    for c in buckets.get(n[:24], []):
        short, long = (n, c) if len(n) <= len(c) else (c, n)
        if len(short) >= 24 and long.startswith(short):
            return True
    return False


def write_json_atomic(path: Path, rows: list) -> None:
    fd, tmp = tempfile.mkstemp(dir=path.parent, suffix=".json")
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            json.dump(rows, f, ensure_ascii=False, separators=(",", ":"))
            f.write("\n")
        os.replace(tmp, path)
    except Exception:
        if os.path.exists(tmp):
            os.remove(tmp)
        raise


def load_json(path: Path) -> list:
    with path.open(encoding="utf-8") as f:
        return json.load(f)


def filter_corpus(
    rows: list, pred, *, dedupe: bool = False
) -> tuple[list, int, int]:
    out: list = []
    seen: set[str] = set()
    buckets: dict[str, list[str]] = {}
    removed = 0
    dupes = 0
    for d in rows:
        title = d.get("title") or ""
        if pred(d):
            removed += 1
            continue
        if dedupe:
            n = normalize_title(title)
            if not n:
                removed += 1
                continue
            if near_duplicate(seen, buckets, n):
                dupes += 1
                continue
            seen.add(n)
            buckets.setdefault(n[:24], []).append(n)
        out.append(d)
    return out, removed, dupes


def load_git_head_web3() -> list:
    try:
        raw = subprocess.check_output(
            ["git", "show", "HEAD:public/web3-reports-data.json"],
            cwd=ROOT,
            stderr=subprocess.DEVNULL,
        )
        return json.loads(raw)
    except (subprocess.CalledProcessError, json.JSONDecodeError):
        return []


def merge_missing_on_topic(current: list, head: list) -> tuple[list, int]:
    seen = {normalize_title(d.get("title", "")) for d in current}
    buckets: dict[str, list[str]] = {}
    for n in seen:
        if n:
            buckets.setdefault(n[:24], []).append(n)
    added = 0
    merged = list(current)
    for d in head:
        if web3_is_false_positive(d):
            continue
        n = normalize_title(d.get("title") or "")
        if not n or near_duplicate(seen, buckets, n):
            continue
        seen.add(n)
        buckets.setdefault(n[:24], []).append(n)
        merged.append(d)
        added += 1
    return merged, added


NEEDLES_GONE = [
    "Sarcopenia: revised European consensus",
    "acute pancreatitis",
    "Advances in Cryptology",
    "MacArthur Award Lecture",
    "Einstein Telescope",
    "token bucket characterization",
    "AAVE/creole",
    "Continuous cultures of fused cells",
    "Vitamin D Deficiency",
    "Atlanta classification",
    "Prevalence and Control of Hypercholesterolaemia",
    "DEFI‐ALPHA cohort",
    "out-of-hospital cardiac arrest",
    "Fe(DAPP)",
]

MUST_STAY = [
    "Bitcoin: A Peer-to-Peer Electronic Cash System",
    "Hyperledger fabric",
    "IPFS - Content Addressed",
    "Polkadot: Vision",
    "Aave Protocol Whitepaper",
    "Random Forests",
    "Attention Is All You Need",
]


def corpus_has(rows: list, needle: str) -> bool:
    n = needle.lower()
    return any(n in (d.get("title") or "").lower() for d in rows)


def sort_reports_by_citations(rows: list) -> list:
    return sorted(
        rows,
        key=lambda d: (-(d.get("citations") or 0), d.get("date") or ""),
    )


def default_report_slice(rows: list, n: int = 1000) -> list:
    return sort_reports_by_citations(rows)[:n]


def count_web3_medical_no_chain(rows: list) -> int:
    n = 0
    for d in rows:
        blob = record_blob(d)
        if W3_MEDICAL.search(blob) and web3_medical_without_chain(blob):
            n += 1
    return n


def main() -> None:
    paths = {
        "web3": PUBLIC / "web3-reports-data.json",
        "web3_default": PUBLIC / "web3-reports-default.json",
        "ai": PUBLIC / "ai-reports-data.json",
        "ai_default": PUBLIC / "ai-reports-default.json",
    }

    web3_before = load_json(paths["web3"])
    ai_before = load_json(paths["ai"])

    web3, w_rm, w_dup = filter_corpus(web3_before, web3_is_false_positive, dedupe=True)
    head = load_git_head_web3()
    web3, w_added = merge_missing_on_topic(web3, head)
    web3, w_rm2, w_dup2 = filter_corpus(web3, web3_is_false_positive, dedupe=True)

    ai, a_rm, _ = filter_corpus(ai_before, ai_is_false_positive, dedupe=False)
    ai, a_rm2, _ = filter_corpus(ai, ai_is_false_positive, dedupe=False)

    write_json_atomic(paths["web3"], web3)
    write_json_atomic(paths["ai"], ai)
    wdef = default_report_slice(web3)
    adef = default_report_slice(ai)
    write_json_atomic(paths["web3_default"], wdef)
    write_json_atomic(paths["ai_default"], adef)

    web3_uniq = len({normalize_title(d["title"]) for d in web3})

    print("=== filter-report-false-positives ===")
    print(f"web3: {len(web3_before)} -> {len(web3)} (removed {w_rm + w_rm2}, dupes {w_dup + w_dup2}, restored {w_added})")
    print(f"web3 unique titles: {web3_uniq}")
    print(f"ai: {len(ai_before)} -> {len(ai)} (removed {a_rm + a_rm2})")

    failures: list[str] = []
    for needle in NEEDLES_GONE:
        if corpus_has(web3 + ai, needle):
            failures.append(f"needle still present: {needle}")
    for needle in MUST_STAY:
        if not corpus_has(web3 + ai, needle):
            failures.append(f"missing required: {needle}")

    for needle in NEEDLES_GONE:
        if corpus_has(wdef, needle):
            failures.append(f"needle in web3 default: {needle}")
    for needle in NEEDLES_GONE:
        if corpus_has(adef, needle):
            failures.append(f"needle in ai default: {needle}")

    med_nc = count_web3_medical_no_chain(web3)
    med_nc_def = count_web3_medical_no_chain(wdef)
    print(f"web3 medical-no-chain remaining: full={med_nc} default={med_nc_def}")
    if med_nc or med_nc_def:
        failures.append(
            f"web3 medical-no-chain must be 0 (full={med_nc}, default={med_nc_def})"
        )

    for label, pattern in (
        ("depinning", r"(?i)depinning"),
        ("dapp-bq", r"(?i)dapp-?bq"),
        ("personality DAPP", r"(?i)dimensional assessment of personality"),
    ):
        if sum(1 for d in web3 if re.search(pattern, record_blob(d))):
            failures.append(f"residual {label} in web3 corpus")

    if failures:
        print("VERIFICATION FAILED:")
        for f in failures:
            print(f"  - {f}")
        raise SystemExit(1)

    print("second-pass: 0 known needles in full + default corpora")
    print("\nweb3 default top 10:")
    for d in wdef[:10]:
        print(f"  {d.get('citations', 0):6} | {d['title'][:90]}")
    print("\nai default top 5:")
    for d in adef[:5]:
        print(f"  {d.get('citations', 0):6} | {d['title'][:90]}")


if __name__ == "__main__":
    main()