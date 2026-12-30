"""Material efímero para una prueba local. No escribe archivos de claves."""
from cryptography import x509
from cryptography.hazmat.primitives import serialization as ser, hashes
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.x509.oid import NameOID, ExtendedKeyUsageOID
import datetime as dt, ipaddress, json
now = dt.datetime.now(dt.timezone.utc)
def issue(name, parent=None):
    key = ec.generate_private_key(ec.SECP256R1())
    dn = x509.Name([x509.NameAttribute(NameOID.COMMON_NAME, name)])
    req = x509.CertificateBuilder().subject_name(dn).issuer_name(parent[1].subject if parent else dn).public_key(key.public_key()).serial_number(x509.random_serial_number()).not_valid_before(now-dt.timedelta(minutes=3)).not_valid_after(now+dt.timedelta(minutes=10))
    req = req.add_extension(x509.BasicConstraints(ca=parent is None,path_length=None),critical=True)
    if parent:
        req = req.add_extension(x509.ExtendedKeyUsage([ExtendedKeyUsageOID.SERVER_AUTH if name=='localhost' else ExtendedKeyUsageOID.CLIENT_AUTH]),False)
    if name=='localhost':
        req = req.add_extension(x509.SubjectAlternativeName([x509.IPAddress(ipaddress.ip_address('127.0.0.1'))]),False)
    return key,req.sign(parent[0] if parent else key, hashes.SHA256())
ca=issue('Prueba local AYORK')
result={'ca':ca[1].public_bytes(ser.Encoding.PEM).decode()}
for name in ['localhost','Autor','Otro']:
    k,c=issue(name,ca)
    result[name]={'cert':c.public_bytes(ser.Encoding.PEM).decode(),'key':k.private_bytes(ser.Encoding.PEM,ser.PrivateFormat.PKCS8,ser.NoEncryption()).decode()}
print(json.dumps(result))